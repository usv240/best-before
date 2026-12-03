-- Best Before: the facts every label is built from, and the functions that decide every date, state and dollar.
-- Guests (anon) can read facts and launches, call the functions, and nothing else.

create table public.facts (
  id bigint generated always as identity primary key,
  shelf text not null,              -- Lambda, Databases, Containers, AI models, Servers, Platforms
  service text not null,            -- e.g. AWS Lambda, Amazon RDS for PostgreSQL, Amazon EKS
  item text not null,               -- exact identifier, e.g. python3.10, 13, 1.34, al2
  display_name text not null,       -- e.g. Python 3.10, PostgreSQL 13, Kubernetes 1.34
  best_before date,                 -- end of standard support or deprecation
  best_before_event text,           -- plain words for that date
  use_by date,                      -- updates blocked or extended support ends
  use_by_event text,
  consequence text not null,        -- plain-English consequence after best before
  replacement text,                 -- recommended swap (our recommendation unless the source says otherwise)
  fix_cli text,                     -- one CLI command
  fix_cfn text,                     -- one CloudFormation line
  monthly_cost_usd numeric,         -- extra cost of waiting per month, if any
  cost_assumptions text,            -- what the dollar figure assumes
  source_url text not null,
  checked date not null default date '2026-12-02',
  unique (service, item)
);

create table public.launches (
  id bigint generated always as identity primary key,
  launched date not null,
  service text not null,
  title text not null,
  summary text not null,
  keywords text not null,           -- comma separated words a stack would contain
  url text not null
);

create table public.fridge_checks (
  id bigint generated always as identity primary key,
  item_count int not null,
  past_count int not null,
  checked_at timestamptz not null default now()
);

alter table public.facts enable row level security;
alter table public.launches enable row level security;
alter table public.fridge_checks enable row level security;

grant select on public.facts, public.launches to anon;
create policy "facts are public" on public.facts for select to anon using (true);
create policy "launches are public" on public.launches for select to anon using (true);
-- fridge_checks: no direct guest access; written only by the security definer function below.

-- The state of one item on a given day. The database decides; the model never writes a date.
create or replace function public.item_state(bb date, ub date, as_of date)
returns text language sql immutable as $$
  select case
    when ub is not null and as_of >= ub then 'past_use_by'
    when bb is not null and as_of >= bb then 'past_best_before'
    when bb is not null and as_of >= bb - 180 then 'use_soon'
    else 'fresh'
  end
$$;

create or replace function public.label_for(p_service text, p_item text, p_as_of date default current_date)
returns json language sql stable as $$
  select json_build_object(
    'shelf', f.shelf, 'service', f.service, 'item', f.item, 'display_name', f.display_name,
    'best_before', f.best_before, 'best_before_event', f.best_before_event,
    'use_by', f.use_by, 'use_by_event', f.use_by_event,
    'state', public.item_state(f.best_before, f.use_by, p_as_of),
    'days_to_best_before', case when f.best_before is null then null else f.best_before - p_as_of end,
    'days_to_use_by', case when f.use_by is null then null else f.use_by - p_as_of end,
    'consequence', f.consequence, 'replacement', f.replacement,
    'fix_cli', f.fix_cli, 'fix_cfn', f.fix_cfn,
    'monthly_cost_usd', case when public.item_state(f.best_before, f.use_by, p_as_of) in ('past_best_before','past_use_by') then f.monthly_cost_usd else 0 end,
    'cost_assumptions', f.cost_assumptions,
    'source_url', f.source_url, 'checked', f.checked
  )
  from public.facts f where f.service = p_service and f.item = p_item
$$;

-- Check a whole fridge: items is a JSON array of {"service": ..., "item": ...}.
create or replace function public.check_fridge(items json, p_as_of date default current_date)
returns json language plpgsql security definer set search_path = public as $$
declare
  labels json;
  n int;
  past int;
  cost numeric;
begin
  select coalesce(json_agg(l order by (l->>'state') desc), '[]'::json) into labels
  from (
    select public.label_for(x->>'service', x->>'item', p_as_of) as l
    from json_array_elements(items) x
  ) s where l is not null;
  select count(*) into n from json_array_elements(labels);
  select count(*) into past from json_array_elements(labels) e where e->>'state' in ('past_best_before','past_use_by');
  select coalesce(sum((e->>'monthly_cost_usd')::numeric), 0) into cost from json_array_elements(labels) e;
  insert into public.fridge_checks(item_count, past_count) values (n, past);
  return json_build_object('as_of', p_as_of, 'items', n, 'past_their_best', past,
                           'monthly_cost_usd', cost, 'labels', labels);
end
$$;

create or replace function public.fridge_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'facts', (select count(*) from public.facts),
    'services', (select count(distinct service) from public.facts),
    'fridges_checked', (select count(*) from public.fridge_checks),
    'fridges_checked_today', (select count(*) from public.fridge_checks where checked_at >= date_trunc('day', now()))
  )
$$;

grant execute on function public.item_state(date, date, date) to anon;
grant execute on function public.label_for(text, text, date) to anon;
grant execute on function public.check_fridge(json, date) to anon;
grant execute on function public.fridge_stats() to anon;
