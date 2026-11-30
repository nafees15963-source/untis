-- Schulauswahl beim Login; Benutzernamen sind pro Schule eindeutig
drop index if exists students_username_idx;
create unique index if not exists students_school_username_idx on students (school_id, lower(username));

create or replace function public_schools() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]'::jsonb) from schools
$$;

drop function if exists student_login(text, text);
create or replace function student_login(p_username text, p_password text, p_school_id uuid default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s students; v_token text; n int;
begin
  select count(*) into n from students
   where lower(username) = lower(trim(p_username)) and active
     and (p_school_id is null or school_id = p_school_id);
  if n = 1 then
    select * into s from students
     where lower(username) = lower(trim(p_username)) and active
       and (p_school_id is null or school_id = p_school_id);
  end if;
  if s.id is null or s.pw_hash is null or s.pw_hash <> extensions.crypt(p_password, s.pw_hash) then
    perform pg_sleep(0.4);
    raise exception 'INVALID_LOGIN';
  end if;
  v_token := _new_token();
  insert into sessions (token, kind, user_id) values (v_token, 'student', s.id);
  return jsonb_build_object('token', v_token, 'username', s.username,
    'first_name', s.first_name, 'last_name', s.last_name, 'school_id', s.school_id,
    'school_name', (select name from schools where id = s.school_id));
end $$;

revoke execute on function public_schools() from public;
revoke execute on function student_login(text, text, uuid) from public;
grant execute on function public_schools() to anon, authenticated;
grant execute on function student_login(text, text, uuid) to anon, authenticated;
