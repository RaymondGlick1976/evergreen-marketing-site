-- What the hourly audit task and the approve button may do. Called only by the site, with its private key.
alter table public.free_audit_requests drop constraint free_audit_requests_status_check;
alter table public.free_audit_requests add constraint free_audit_requests_status_check
  check (status in ('new','needs_review','running','ready','sending','sent','failed','declined'));
alter table public.free_audit_requests add column started_at timestamptz, add column data_used int not null default 0;

-- auto_send: false = Raymond approves every audit. review_email and postal_address are set by hand, not in this public file.
insert into public.free_audit_settings values ('auto_send', 'false') on conflict do nothing;

-- p_test keeps previews to test requests and the live site to real ones
create function public.free_audit_task(p_key text, p_test boolean, p_action text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.free_audit_requests;
  v_id uuid := nullif(p->>'id', '')::uuid;
begin
  if not public.free_audit_key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;

  if p_action = 'claim' then
    -- A run that stopped partway is tried once more, then given up
    update public.free_audit_requests set status = 'failed', notes = 'Stopped partway twice'
      where is_test = p_test and status = 'running' and attempts >= 2 and started_at < now() - interval '50 minutes';
    update public.free_audit_requests set status = 'running', attempts = attempts + 1, started_at = now(), data_used = 0
      where id = (select q.id from public.free_audit_requests q
        where q.is_test = p_test and (q.status = 'new' or (q.status = 'running' and q.started_at < now() - interval '50 minutes'))
        order by q.created_at limit 1 for update skip locked)
      returning * into r;
  elsif p_action = 'data' then
    -- Lookups cost money, so each audit has a limit
    update public.free_audit_requests set data_used = data_used + 1
      where id = v_id and is_test = p_test and status = 'running' and data_used < 60 returning * into r;
  elsif p_action = 'finish' then
    update public.free_audit_requests set status = 'ready', score = (p->>'score')::int, top_problems = p->'top_problems', pdf_path = p->>'pdf_path', notes = null
      where id = v_id and is_test = p_test and status = 'running' returning * into r;
  elsif p_action = 'fail' then
    update public.free_audit_requests set status = case when (p->>'retry')::boolean and attempts < 2 then 'new' else 'failed' end, notes = left(p->>'reason', 500)
      where id = v_id and is_test = p_test and status = 'running' returning * into r;
  elsif p_action = 'get' then
    select * into r from public.free_audit_requests where id = v_id and is_test = p_test;
  elsif p_action = 'sending' then
    -- Only one caller can move it on, so an audit can't be sent twice
    update public.free_audit_requests set status = 'sending' where id = v_id and is_test = p_test and status = 'ready' returning * into r;
  elsif p_action = 'sent' then
    update public.free_audit_requests set status = 'sent', sent_at = now() where id = v_id and is_test = p_test and status = 'sending' returning * into r;
  elsif p_action = 'unsent' then
    update public.free_audit_requests set status = 'ready', notes = left(p->>'reason', 500) where id = v_id and is_test = p_test and status = 'sending' returning * into r;
  elsif p_action = 'decline' then
    update public.free_audit_requests set status = 'failed', notes = 'Raymond chose not to send it' where id = v_id and is_test = p_test and status = 'ready' returning * into r;
  else raise exception 'unknown action';
  end if;

  if r.id is null then return null; end if;
  return to_jsonb(r) || jsonb_build_object(
    'auto_send', (select value = 'true' from public.free_audit_settings where name = 'auto_send'),
    'review_email', (select value from public.free_audit_settings where name = 'review_email'),
    'postal_address', (select value from public.free_audit_settings where name = 'postal_address'));
end $$;
revoke all on function public.free_audit_task(text, boolean, text, jsonb) from public, authenticated;
grant execute on function public.free_audit_task(text, boolean, text, jsonb) to anon;
