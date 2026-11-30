-- Stundenplan-App: Schema, Sicherheit und RPC-Funktionen
-- Alle Tabellen haben RLS aktiv und KEINE Policies: der öffentliche (publishable) Key
-- kann nichts direkt lesen. Zugriff läuft ausschließlich über die Funktionen unten,
-- die ein Sitzungs-Token prüfen.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabellen ----------
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb
);

create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  pw_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  username text not null,
  pw_hash text,
  class_name text,
  email text,
  street text,
  zip text,
  city text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists students_username_idx on students (lower(username));

create table if not exists sessions (
  token text primary key,
  kind text not null check (kind in ('student', 'admin')),
  user_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '180 days'
);

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  short text not null,
  name text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  short text not null,
  name text,
  color text not null default '#1e88e5',
  created_at timestamptz not null default now()
);

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  short text not null,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists periods (
  id uuid primary key default gen_random_uuid(),
  sort int not null default 0,
  label text not null,
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now()
);

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  weekday int not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  subject_id uuid references subjects on delete set null,
  teacher_id uuid references teachers on delete set null,
  room_id uuid references rooms on delete set null,
  title text,
  class_text text,
  student_ids uuid[] not null default '{}',
  valid_from date,
  valid_to date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists lesson_changes (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons on delete cascade,
  date date not null,
  type text not null check (type in ('cancel', 'substitution', 'room', 'info')),
  teacher_id uuid references teachers on delete set null,
  room_id uuid references rooms on delete set null,
  subject_id uuid references subjects on delete set null,
  note text,
  created_at timestamptz not null default now(),
  unique (lesson_id, date)
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text,
  body text not null default '',
  date_from date,
  date_to date,
  student_ids uuid[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_teacher_id uuid references teachers on delete set null,
  sender_name text,
  subject text not null default '',
  body text not null default '',
  sent_at timestamptz not null default now(),
  student_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists message_reads (
  message_id uuid references messages on delete cascade,
  student_id uuid references students on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, student_id)
);

create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  start_time time,
  end_time time,
  subject_id uuid references subjects on delete set null,
  title text not null default '',
  class_text text,
  room_id uuid references rooms on delete set null,
  student_ids uuid[] not null default '{}',
  note text,
  created_at timestamptz not null default now()
);

create table if not exists office_hours (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references teachers on delete cascade,
  weekday int check (weekday between 1 and 7),
  start_time time,
  end_time time,
  room_id uuid references rooms on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists absences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students on delete cascade,
  date_from date not null,
  date_to date,
  start_time time,
  end_time time,
  reason text,
  status text not null default 'open' check (status in ('open', 'excused', 'unexcused')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date_from date not null,
  date_to date,
  kind text not null default 'event' check (kind in ('holiday', 'event', 'exam', 'other')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists news (
  id uuid primary key default gen_random_uuid(),
  version text,
  date date not null default current_date,
  body text not null default '',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['settings','admins','students','sessions','teachers','subjects','rooms','periods',
    'lessons','lesson_changes','announcements','messages','message_reads','exams','office_hours','absences',
    'calendar_events','news']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- Hilfsfunktionen (intern) ----------
create or replace function _auth(p_token text, p_kind text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select user_id into v from sessions
   where token = p_token and kind = p_kind and expires_at > now();
  if v is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;
  return v;
end $$;

create or replace function _new_token() returns text
language sql volatile set search_path = public, extensions as $$
  select encode(extensions.gen_random_bytes(32), 'hex')
$$;

-- ---------- Öffentlich ----------
create or replace function public_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select data from settings where id = 1), '{}'::jsonb)
$$;

-- ---------- Schüler ----------
create or replace function student_login(p_username text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s students; v_token text;
begin
  select * into s from students
   where lower(username) = lower(trim(p_username)) and active;
  if s.id is null or s.pw_hash is null or s.pw_hash <> extensions.crypt(p_password, s.pw_hash) then
    perform pg_sleep(0.4);
    raise exception 'INVALID_LOGIN';
  end if;
  v_token := _new_token();
  insert into sessions (token, kind, user_id) values (v_token, 'student', s.id);
  return jsonb_build_object('token', v_token, 'username', s.username,
    'first_name', s.first_name, 'last_name', s.last_name);
end $$;

create or replace function student_logout(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from sessions where token = p_token
$$;

create or replace function student_change_password(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v uuid := _auth(p_token, 'student'); h text;
begin
  select pw_hash into h from students where id = v;
  if h is null or h <> extensions.crypt(p_old, h) then raise exception 'WRONG_PASSWORD'; end if;
  if length(coalesce(p_new, '')) < 6 then raise exception 'PASSWORD_TOO_SHORT'; end if;
  update students set pw_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = v;
end $$;

create or replace function student_update_email(p_token text, p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'student');
begin
  update students set email = nullif(trim(p_email), '') where id = v;
end $$;

create or replace function student_mark_read(p_token text, p_message_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'student');
begin
  insert into message_reads (message_id, student_id) values (p_message_id, v)
  on conflict do nothing;
end $$;

create or replace function student_data(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'student'); r jsonb;
begin
  select jsonb_build_object(
    'me', (select to_jsonb(s) - 'pw_hash' from students s where s.id = v),
    'settings', public_settings(),
    'periods', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort, p.start_time) from periods p), '[]'),
    'subjects', coalesce((select jsonb_agg(to_jsonb(x)) from subjects x), '[]'),
    'teachers', coalesce((select jsonb_agg(to_jsonb(x) - 'email') from teachers x), '[]'),
    'rooms', coalesce((select jsonb_agg(to_jsonb(x)) from rooms x), '[]'),
    'lessons', coalesce((select jsonb_agg(to_jsonb(l) - 'student_ids') from lessons l where v = any(l.student_ids)), '[]'),
    'changes', coalesce((select jsonb_agg(to_jsonb(c)) from lesson_changes c
        join lessons l on l.id = c.lesson_id where v = any(l.student_ids)), '[]'),
    'announcements', coalesce((select jsonb_agg(to_jsonb(a) - 'student_ids' order by a.sort, a.created_at)
        from announcements a
        where (cardinality(a.student_ids) = 0 or v = any(a.student_ids))
          and (a.date_to is null or a.date_to >= current_date - 1)), '[]'),
    'messages', coalesce((select jsonb_agg((to_jsonb(m) - 'student_ids') || jsonb_build_object(
          'read', exists(select 1 from message_reads mr where mr.message_id = m.id and mr.student_id = v),
          'sender_short', coalesce(m.sender_name, (select t.short from teachers t where t.id = m.sender_teacher_id)))
        order by m.sent_at desc)
        from messages m where cardinality(m.student_ids) = 0 or v = any(m.student_ids)), '[]'),
    'exams', coalesce((select jsonb_agg(to_jsonb(e) - 'student_ids' order by e.date, e.start_time)
        from exams e where cardinality(e.student_ids) = 0 or v = any(e.student_ids)), '[]'),
    'office_hours', coalesce((select jsonb_agg(to_jsonb(o) order by o.weekday, o.start_time) from office_hours o), '[]'),
    'absences', coalesce((select jsonb_agg(to_jsonb(a) order by a.date_from desc) from absences a where a.student_id = v), '[]'),
    'calendar', coalesce((select jsonb_agg(to_jsonb(c) order by c.date_from) from calendar_events c), '[]'),
    'news', coalesce((select jsonb_agg(to_jsonb(n) order by n.date desc) from news n), '[]')
  ) into r;
  return r;
end $$;

-- ---------- Admin ----------
create or replace function admin_login(p_username text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a admins; v_token text;
begin
  select * into a from admins where lower(username) = lower(trim(p_username));
  if a.id is null or a.pw_hash <> extensions.crypt(p_password, a.pw_hash) then
    perform pg_sleep(0.6);
    raise exception 'INVALID_LOGIN';
  end if;
  v_token := _new_token();
  insert into sessions (token, kind, user_id, expires_at) values (v_token, 'admin', a.id, now() + interval '7 days');
  return jsonb_build_object('token', v_token, 'username', a.username);
end $$;

create or replace function admin_change_password(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v uuid := _auth(p_token, 'admin'); h text;
begin
  select pw_hash into h from admins where id = v;
  if h <> extensions.crypt(p_old, h) then raise exception 'WRONG_PASSWORD'; end if;
  if length(coalesce(p_new, '')) < 8 then raise exception 'PASSWORD_TOO_SHORT'; end if;
  update admins set pw_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = v;
end $$;

create or replace function _admin_tables() returns text[]
language sql immutable as $$
  select array['students','teachers','subjects','rooms','periods','lessons','lesson_changes','announcements',
    'messages','exams','office_hours','absences','calendar_events','news']
$$;

create or replace function admin_all(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'admin'); r jsonb := '{}'::jsonb; t text; part jsonb;
begin
  foreach t in array _admin_tables() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''pw_hash'' order by x.created_at), ''[]''::jsonb) from %I x', t)
      into part;
    r := r || jsonb_build_object(t, part);
  end loop;
  r := r || jsonb_build_object('settings', public_settings());
  return r;
end $$;

create or replace function admin_upsert(p_token text, p_table text, p_row jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v uuid := _auth(p_token, 'admin');
  v_id uuid;
  v_cols text; v_sets text; v_pw text; v_exists boolean := false; v_out jsonb;
begin
  if not (p_table = any(_admin_tables())) then raise exception 'INVALID_TABLE'; end if;
  v_pw := p_row->>'_password';
  p_row := p_row - 'pw_hash' - 'created_at' - '_password';

  if p_row ? 'id' and nullif(p_row->>'id', '') is not null then
    v_id := (p_row->>'id')::uuid;
    execute format('select exists(select 1 from %I where id = $1)', p_table) into v_exists using v_id;
  else
    v_id := gen_random_uuid();
    p_row := p_row || jsonb_build_object('id', v_id);
  end if;

  if v_exists then
    select string_agg(format('%I = r.%I', c.column_name, c.column_name), ', ') into v_sets
      from information_schema.columns c
     where c.table_schema = 'public' and c.table_name = p_table
       and c.column_name <> 'id' and p_row ? c.column_name;
    if v_sets is not null then
      execute format('update %I t set %s from jsonb_populate_record(null::%I, $1) r where t.id = $2',
        p_table, v_sets, p_table) using p_row, v_id;
    end if;
  else
    select string_agg(quote_ident(c.column_name), ', ') into v_cols
      from information_schema.columns c
     where c.table_schema = 'public' and c.table_name = p_table and p_row ? c.column_name;
    execute format('insert into %I (%s) select %s from jsonb_populate_record(null::%I, $1)',
      p_table, v_cols, v_cols, p_table) using p_row;
  end if;

  if p_table = 'students' and v_pw is not null and v_pw <> '' then
    update students set pw_hash = extensions.crypt(v_pw, extensions.gen_salt('bf')) where id = v_id;
    delete from sessions where kind = 'student' and user_id = v_id;
  end if;

  execute format('select to_jsonb(x) - ''pw_hash'' from %I x where id = $1', p_table) into v_out using v_id;
  return v_out;
end $$;

create or replace function admin_delete(p_token text, p_table text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'admin');
begin
  if not (p_table = any(_admin_tables())) then raise exception 'INVALID_TABLE'; end if;
  execute format('delete from %I where id = $1', p_table) using p_id;
  if p_table = 'students' then delete from sessions where kind = 'student' and user_id = p_id; end if;
end $$;

create or replace function admin_save_settings(p_token text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid := _auth(p_token, 'admin');
begin
  insert into settings (id, data) values (1, p_data)
  on conflict (id) do update set data = settings.data || excluded.data;
  return public_settings();
end $$;

-- ---------- Rechte ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public_settings() to anon, authenticated;
grant execute on function student_login(text, text) to anon, authenticated;
grant execute on function student_logout(text) to anon, authenticated;
grant execute on function student_change_password(text, text, text) to anon, authenticated;
grant execute on function student_update_email(text, text) to anon, authenticated;
grant execute on function student_mark_read(text, uuid) to anon, authenticated;
grant execute on function student_data(text) to anon, authenticated;
grant execute on function admin_login(text, text) to anon, authenticated;
grant execute on function admin_change_password(text, text, text) to anon, authenticated;
grant execute on function admin_all(text) to anon, authenticated;
grant execute on function admin_upsert(text, text, jsonb) to anon, authenticated;
grant execute on function admin_delete(text, text, uuid) to anon, authenticated;
grant execute on function admin_save_settings(text, jsonb) to anon, authenticated;
