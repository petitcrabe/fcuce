-- Run once in the intended Supabase project's SQL editor.
-- No visitor data is exposed to anon/authenticated roles.
begin;
create table if not exists public.ce_visits (
  session_id uuid primary key,
  visitor_hash text not null check (visitor_hash ~ '^[a-f0-9]{64}$'),
  started_at timestamptz not null default now(),
  active_seconds integer not null default 0 check (active_seconds between 0 and 28800),
  updated_at timestamptz not null default now()
);
create index if not exists ce_visits_started on public.ce_visits(started_at);
create index if not exists ce_visits_visitor on public.ce_visits(visitor_hash, started_at);
alter table public.ce_visits enable row level security;
revoke all on public.ce_visits from public, anon, authenticated;
grant select, insert, update on public.ce_visits to service_role;

create or replace function public.ce_record_visit(p_session uuid, p_visitor text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor !~ '^[a-f0-9]{64}$' then return false; end if;
  -- Serialize each visitor's starts, including concurrent requests from multiple tabs.
  perform pg_advisory_xact_lock(hashtextextended(p_visitor, 0));
  if exists(select 1 from public.ce_visits where session_id = p_session and visitor_hash = p_visitor) then return true; end if;
  if exists(select 1 from public.ce_visits where session_id = p_session) then return false; end if;
  if (select count(*) from public.ce_visits where visitor_hash = p_visitor and started_at > now() - interval '1 minute') >= 10 then return false; end if;
  insert into public.ce_visits(session_id, visitor_hash) values(p_session, p_visitor)
    on conflict(session_id) do nothing;
  return true;
end;
$$;

create or replace function public.ce_update_visit(p_session uuid, p_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  -- Absolute totals + greatest make repeated/out-of-order beacons idempotent.
  update public.ce_visits set
    active_seconds = greatest(active_seconds, least(greatest(0, p_seconds), 28800,
      greatest(0, floor(extract(epoch from now() - started_at))::integer))),
    updated_at = now()
  where session_id = p_session and started_at > now() - interval '8 hours 1 minute';
  return found;
end;
$$;

create or replace function public.ce_visit_stats()
returns jsonb language sql stable security definer set search_path = '' as $$
  with totals as (
    select count(*) as visits, count(distinct visitor_hash) as unique_visitors,
      coalesce(avg(active_seconds),0) as average_seconds,
      count(*) filter(where (started_at at time zone 'Asia/Taipei')::date = (now() at time zone 'Asia/Taipei')::date) as today_visits
    from public.ce_visits
  ), calendar as (
    select (now() at time zone 'Asia/Taipei')::date - n as day from generate_series(0,29) n
  ), daily as (
    select (started_at at time zone 'Asia/Taipei')::date as day,
      count(*) as visits, count(distinct visitor_hash) as unique_visitors, avg(active_seconds) as average_seconds
    from public.ce_visits
    where started_at >= (((now() at time zone 'Asia/Taipei')::date - 29)::timestamp at time zone 'Asia/Taipei')
    group by 1
  )
  select jsonb_build_object('visits', t.visits, 'uniqueVisitors', t.unique_visitors,
    'averageSeconds', round(t.average_seconds,1), 'todayVisits', t.today_visits,
    'timezone','Asia/Taipei', 'days', (
      select jsonb_agg(jsonb_build_object('date', c.day::text, 'visits',coalesce(d.visits,0),
        'uniqueVisitors',coalesce(d.unique_visitors,0), 'averageSeconds',round(coalesce(d.average_seconds,0),1)) order by c.day desc)
      from calendar c left join daily d using(day)
    )) from totals t;
$$;

revoke all on function public.ce_record_visit(uuid,text) from public, anon, authenticated;
revoke all on function public.ce_update_visit(uuid,integer) from public, anon, authenticated;
revoke all on function public.ce_visit_stats() from public, anon, authenticated;
grant execute on function public.ce_record_visit(uuid,text) to service_role;
grant execute on function public.ce_update_visit(uuid,integer) to service_role;
grant execute on function public.ce_visit_stats() to service_role;
commit;
