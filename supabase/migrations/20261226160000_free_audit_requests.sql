-- Free audit requests from evergreenleadsmachine.com/free-audit/.
-- Lives in the Local Rank Tracker project. Nothing here is readable or writable with the public key:
-- the site calls the two functions below and must pass a private key, whose hash is in free_audit_settings.

create table public.free_audit_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  is_test boolean not null default false,
  business_name text not null,
  business_key text not null,
  listing_name text not null,
  listing_key text not null,
  place_id text,
  address text,
  town text,
  website text,
  phone text,
  email text not null,
  marketing_ok boolean not null default false,
  ad jsonb not null default '{}',
  visitor text,
  status text not null default 'new' check (status in ('new','needs_review','running','ready','sent','failed','declined')),
  review_reason text,
  -- Set to true on the earlier request to let that business have another audit
  allow_another boolean not null default false,
  score int,
  top_problems jsonb,
  pdf_path text,
  attempts int not null default 0,
  sent_at timestamptz,
  notes text
);
comment on table public.free_audit_requests is 'Free audit requests from the Evergreen Leads Machine landing page. One per business.';
create index on public.free_audit_requests (is_test, business_key);
create index on public.free_audit_requests (is_test, listing_key);
create index on public.free_audit_requests (is_test, place_id);
create index on public.free_audit_requests (status, created_at);

create table public.free_audit_settings (name text primary key, value text not null);
create table public.free_audit_lookups (day date primary key, used int not null default 0);

alter table public.free_audit_requests enable row level security;
alter table public.free_audit_settings enable row level security;
alter table public.free_audit_lookups enable row level security;
revoke all on public.free_audit_requests, public.free_audit_settings, public.free_audit_lookups from anon, authenticated;

-- "Joe's Plumbing, LLC" and "Joes Plumbing" become the same key
create function public.free_audit_name_key(p text) returns text
language sql immutable set search_path = '' as $$
  with a as (select regexp_replace(replace(lower(p), '&', ' and '), '[''’‘`.]', '', 'g') s),
       b as (select trim(regexp_replace(s, '[^[:alnum:]]+', ' ', 'g')) s from a),
       c as (select regexp_replace(regexp_replace(s, '^the ', ''), '( (llc|inc|incorporated|corp|corporation|co|company|ltd|llp|pllc|pc))+$', '') s from b)
  select coalesce(nullif(replace((select s from c), ' ', ''), ''), lower(trim(p)))
$$;

create function public.free_audit_key_ok(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.free_audit_settings
    where name = 'site_key_sha256' and value = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'))
$$;

-- Returns saved, or duplicate when this business already has a request
create function public.free_audit_submit(p_key text, p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_test boolean := coalesce((p->>'is_test')::boolean, true);
  v_bkey text := public.free_audit_name_key(p->>'business_name');
  v_lkey text := public.free_audit_name_key(p->>'listing_name');
  v_place text := nullif(p->>'place_id', '');
  v_reason text;
begin
  if not public.free_audit_key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  -- One at a time, so two quick clicks cannot both get through
  perform pg_advisory_xact_lock(hashtext('free_audit_submit'));

  if exists (select 1 from public.free_audit_requests r
    where r.is_test = v_test and not r.allow_another and r.status <> 'declined'
      and (r.business_key in (v_bkey, v_lkey) or r.listing_key in (v_bkey, v_lkey) or r.place_id = v_place))
  then return 'duplicate'; end if;

  -- The same email may ask for several businesses, but a burst waits for a person
  if (select count(*) from public.free_audit_requests r where r.is_test = v_test and r.email = p->>'email' and r.created_at > now() - interval '1 day') >= 3
    then v_reason := 'More than 3 businesses from one email in a day';
  elsif (select count(*) from public.free_audit_requests r where r.is_test = v_test and r.visitor = p->>'visitor' and r.created_at > now() - interval '1 day') >= 5
    then v_reason := 'More than 5 requests from one connection in a day';
  elsif (select count(*) from public.free_audit_requests r where r.is_test = v_test and r.created_at > now() - interval '1 day') >= 20
    then v_reason := 'More than 20 requests in a day';
  end if;

  insert into public.free_audit_requests (is_test, business_name, business_key, listing_name, listing_key, place_id, address, town, website, phone, email, marketing_ok, ad, visitor, status, review_reason)
  values (v_test, p->>'business_name', v_bkey, p->>'listing_name', v_lkey, v_place, nullif(p->>'address',''), nullif(p->>'town',''), nullif(p->>'website',''), nullif(p->>'phone',''),
    p->>'email', coalesce((p->>'marketing_ok')::boolean, false), coalesce(p->'ad', '{}'), p->>'visitor', case when v_reason is null then 'new' else 'needs_review' end, v_reason);
  return 'saved';
end $$;

-- Each Google lookup costs money, so there is a daily limit
create function public.free_audit_lookup_ok(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_used int;
begin
  if not public.free_audit_key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.free_audit_lookups as l (day, used) values (current_date, 1)
    on conflict (day) do update set used = l.used + 1 returning used into v_used;
  return v_used <= 300;
end $$;

revoke all on function public.free_audit_key_ok(text) from public, anon, authenticated;
revoke all on function public.free_audit_name_key(text) from public, anon, authenticated;
revoke all on function public.free_audit_submit(text, jsonb), public.free_audit_lookup_ok(text) from public, authenticated;
grant execute on function public.free_audit_submit(text, jsonb), public.free_audit_lookup_ok(text) to anon;
