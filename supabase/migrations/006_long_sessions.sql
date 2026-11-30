-- Schüler bleiben angemeldet, bis sie sich abmelden (oder der Admin ein neues Passwort setzt)
alter table sessions alter column expires_at set default now() + interval '10 years';
update sessions set expires_at = now() + interval '10 years' where kind = 'student';
update sessions set expires_at = now() + interval '90 days' where kind = 'admin';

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
  insert into sessions (token, kind, user_id, expires_at) values (v_token, 'admin', a.id, now() + interval '90 days');
  return jsonb_build_object('token', v_token, 'username', a.username);
end $$;
