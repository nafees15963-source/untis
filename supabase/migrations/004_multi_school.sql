-- Mehrere Schulen und Klassen
create table if not exists schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
alter table schools enable row level security;
alter table classes enable row level security;
revoke all on schools, classes from anon, authenticated;

-- Bestehende Daten der ersten Schule zuordnen
insert into schools (name)
select coalesce((select data->>'school_name' from settings where id = 1), 'Meine Schule')
where not exists (select 1 from schools);

do $$
declare t text; s uuid := (select id from schools order by created_at limit 1);
begin
  foreach t in array array['students','teachers','subjects','rooms','periods','lessons','announcements',
    'messages','exams','office_hours','calendar_events']
  loop
    execute format('alter table %I add column if not exists school_id uuid references schools on delete cascade', t);
    execute format('update %I set school_id = $1 where school_id is null', t) using s;
  end loop;
end $$;

alter table students add column if not exists class_id uuid references classes on delete set null;
do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'students' and column_name = 'class_name') then
    insert into classes (school_id, name)
    select distinct school_id, class_name from students where class_name is not null and class_name <> '';
    update students s set class_id = c.id from classes c
     where c.school_id = s.school_id and c.name = s.class_name;
    alter table students drop column class_name;
  end if;
end $$;

alter table lessons add column if not exists class_ids uuid[] not null default '{}';
alter table announcements add column if not exists class_ids uuid[] not null default '{}';
alter table messages add column if not exists class_ids uuid[] not null default '{}';
alter table exams add column if not exists class_ids uuid[] not null default '{}';

create or replace function _admin_tables() returns text[]
language sql immutable as $$
  select array['schools','classes','students','teachers','subjects','rooms','periods','lessons','lesson_changes',
    'announcements','messages','exams','office_hours','absences','calendar_events','news']
$$;

-- Schüler sehen nur die Daten ihrer Schule (und ihrer Klasse)
create or replace function student_data(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v uuid := _auth(p_token, 'student');
  sc uuid; cl uuid; r jsonb;
begin
  select school_id, class_id into sc, cl from students where id = v;
  select jsonb_build_object(
    'me', (select (to_jsonb(s) - 'pw_hash') || jsonb_build_object('class_name', (select name from classes where id = s.class_id))
           from students s where s.id = v),
    'settings', public_settings()
       || coalesce((select data from schools where id = sc), '{}'::jsonb)
       || jsonb_build_object('school_name', (select name from schools where id = sc)),
    'periods', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort, p.start_time) from periods p where p.school_id = sc), '[]'),
    'subjects', coalesce((select jsonb_agg(to_jsonb(x)) from subjects x where x.school_id = sc), '[]'),
    'teachers', coalesce((select jsonb_agg(to_jsonb(x) - 'email') from teachers x where x.school_id = sc), '[]'),
    'rooms', coalesce((select jsonb_agg(to_jsonb(x)) from rooms x where x.school_id = sc), '[]'),
    'lessons', coalesce((select jsonb_agg(to_jsonb(l) - 'student_ids' - 'class_ids') from lessons l
        where l.school_id = sc and (v = any(l.student_ids) or (cl is not null and cl = any(l.class_ids)))), '[]'),
    'changes', coalesce((select jsonb_agg(to_jsonb(c)) from lesson_changes c join lessons l on l.id = c.lesson_id
        where l.school_id = sc and (v = any(l.student_ids) or (cl is not null and cl = any(l.class_ids)))), '[]'),
    'announcements', coalesce((select jsonb_agg(to_jsonb(a) - 'student_ids' - 'class_ids' order by a.sort, a.created_at)
        from announcements a
        where a.school_id = sc
          and ((cardinality(a.student_ids) = 0 and cardinality(a.class_ids) = 0) or v = any(a.student_ids) or cl = any(a.class_ids))
          and (a.date_to is null or a.date_to >= current_date - 1)), '[]'),
    'messages', coalesce((select jsonb_agg((to_jsonb(m) - 'student_ids' - 'class_ids') || jsonb_build_object(
          'read', exists(select 1 from message_reads mr where mr.message_id = m.id and mr.student_id = v),
          'sender_short', coalesce(m.sender_name, (select t.short from teachers t where t.id = m.sender_teacher_id)))
        order by m.sent_at desc)
        from messages m where m.school_id = sc
          and ((cardinality(m.student_ids) = 0 and cardinality(m.class_ids) = 0) or v = any(m.student_ids) or cl = any(m.class_ids))), '[]'),
    'exams', coalesce((select jsonb_agg(to_jsonb(e) - 'student_ids' - 'class_ids' order by e.date, e.start_time)
        from exams e where e.school_id = sc
          and ((cardinality(e.student_ids) = 0 and cardinality(e.class_ids) = 0) or v = any(e.student_ids) or cl = any(e.class_ids))), '[]'),
    'office_hours', coalesce((select jsonb_agg(to_jsonb(o) order by o.weekday, o.start_time) from office_hours o where o.school_id = sc), '[]'),
    'absences', coalesce((select jsonb_agg(to_jsonb(a) order by a.date_from desc) from absences a where a.student_id = v), '[]'),
    'calendar', coalesce((select jsonb_agg(to_jsonb(c) order by c.date_from) from calendar_events c where c.school_id = sc), '[]'),
    'news', coalesce((select jsonb_agg(to_jsonb(n) order by n.date desc) from news n), '[]')
  ) into r;
  return r;
end $$;

revoke execute on function _admin_tables() from public, anon, authenticated;
