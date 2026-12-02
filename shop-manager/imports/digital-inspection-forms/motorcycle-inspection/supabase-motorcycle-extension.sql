-- 365 Motor Sales — Motorcycle inspection extension (49cc+)
-- Additive migration for the generic inspection system.
-- Review existing table/enum names and foreign keys in a development branch before production.

create extension if not exists pgcrypto;

-- Motorcycle master attributes are kept separate from generic vehicle identity.
create table if not exists public.motorcycle_profiles (
  vehicle_id uuid primary key references public.vehicles(id) on delete cascade,
  engine_number text,
  motorcycle_type text not null default 'STANDARD',
  engine_cc integer,
  motor_power_kw numeric(8,2),
  powertrain text not null default 'GASOLINE',
  transmission text,
  final_drive text,
  cooling_type text,
  brake_system text,
  color text,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint motorcycle_combustion_displacement check (
    powertrain in ('BATTERY_ELECTRIC','OTHER') or engine_cc is null or engine_cc >= 49
  ),
  constraint motorcycle_electric_power check (
    powertrain <> 'BATTERY_ELECTRIC' or motor_power_kw is not null
  )
);

create table if not exists public.motorcycle_inspection_metrics (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.inspection_reports(id) on delete cascade,
  metric_group text not null,
  metric_code text not null,
  position_code text,
  numeric_value numeric,
  text_value text,
  unit text,
  result_status public.inspection_status,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(report_id, metric_code, position_code)
);

create table if not exists public.motorcycle_installed_components (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  vehicle_event_id uuid references public.vehicle_events(id) on delete set null,
  work_order_id uuid,
  inspection_report_id uuid references public.inspection_reports(id) on delete set null,
  component_system text not null,
  component_location text,
  part_name text not null,
  brand text,
  part_number text,
  quantity numeric not null default 1,
  warranty_text text,
  installed_at timestamptz not null,
  installed_odometer numeric(12,1),
  odometer_unit text check (odometer_unit in ('km','mi','hours')),
  verification public.verification_level not null default 'SHOP_REPORTED',
  receipt_media_id uuid references public.inspection_media(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.motorcycle_work_order_event_keys (
  work_order_id uuid not null,
  completion_version integer not null,
  report_id uuid not null references public.inspection_reports(id) on delete restrict,
  vehicle_event_id uuid not null references public.vehicle_events(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key(work_order_id, completion_version)
);

create index if not exists idx_motorcycle_metrics_report on public.motorcycle_inspection_metrics(report_id, metric_group);
create index if not exists idx_motorcycle_components_vehicle_date on public.motorcycle_installed_components(vehicle_id, installed_at desc);
create index if not exists idx_motorcycle_components_part on public.motorcycle_installed_components(part_number);

-- Validate motorcycle requirements before generic finalization is called.
create or replace function public.validate_motorcycle_inspection(p_report_id uuid)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  r public.inspection_reports;
  mp public.motorcycle_profiles;
  applicable_count integer;
  checked_count integer;
begin
  select * into r from public.inspection_reports where id=p_report_id;
  if r.id is null then raise exception 'Inspection report not found'; end if;

  select m.* into mp
  from public.motorcycle_profiles m
  where m.vehicle_id=r.vehicle_id;

  if mp.vehicle_id is null then raise exception 'Motorcycle profile is required'; end if;
  if mp.powertrain <> 'BATTERY_ELECTRIC' and coalesce(mp.engine_cc,0) < 49 then
    raise exception 'Combustion motorcycle displacement must be 49cc or more';
  end if;
  if mp.powertrain = 'BATTERY_ELECTRIC' and mp.motor_power_kw is null then
    raise exception 'Electric motorcycle motor power is required';
  end if;

  select count(*) filter (where status <> 'NA'), count(*) filter (where status is not null)
  into applicable_count, checked_count
  from public.inspection_items where report_id=p_report_id;

  if checked_count = 0 then raise exception 'No motorcycle checkpoints completed'; end if;

  if exists(
    select 1
    from public.inspection_items i
    where i.report_id=p_report_id and i.status='BAD'
      and (
        coalesce(length(trim(i.technician_note)),0)=0
        or not exists(select 1 from public.inspection_media m where m.inspection_item_id=i.id)
      )
  ) then
    raise exception 'Every immediate motorcycle finding requires a technician note and linked photo';
  end if;
end $$;

-- Recommended wrapper: validate motorcycle-specific rules, then call core immutable finalizer.
create or replace function public.finalize_motorcycle_inspection(p_report_id uuid, p_payload jsonb)
returns public.inspection_reports
language plpgsql
security definer
set search_path=public
as $$
begin
  perform public.validate_motorcycle_inspection(p_report_id);
  return public.finalize_inspection_report(p_report_id, p_payload);
end $$;

alter table public.motorcycle_profiles enable row level security;
alter table public.motorcycle_inspection_metrics enable row level security;
alter table public.motorcycle_installed_components enable row level security;
alter table public.motorcycle_work_order_event_keys enable row level security;

create policy motorcycle_profiles_select on public.motorcycle_profiles for select using (
  exists(select 1 from public.vehicles v where v.id=vehicle_id and (v.owner_id=auth.uid()))
  or exists(select 1 from public.inspection_reports r where r.vehicle_id=vehicle_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()))
);
create policy motorcycle_profiles_write on public.motorcycle_profiles for all using (
  exists(select 1 from public.vehicles v where v.id=vehicle_id and v.owner_id=auth.uid())
) with check (
  exists(select 1 from public.vehicles v where v.id=vehicle_id and v.owner_id=auth.uid())
);

create policy motorcycle_metrics_select on public.motorcycle_inspection_metrics for select using (
  exists(select 1 from public.inspection_reports r join public.vehicles v on v.id=r.vehicle_id
    where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid() or v.owner_id=auth.uid()))
);
create policy motorcycle_metrics_write on public.motorcycle_inspection_metrics for all using (
  exists(select 1 from public.inspection_reports r where r.id=report_id and not r.finalized and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()))
) with check (
  exists(select 1 from public.inspection_reports r where r.id=report_id and not r.finalized and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()))
);

create policy motorcycle_components_select on public.motorcycle_installed_components for select using (
  exists(select 1 from public.vehicles v where v.id=vehicle_id and v.owner_id=auth.uid())
  or created_by=auth.uid()
);
create policy motorcycle_components_insert on public.motorcycle_installed_components for insert with check (created_by=auth.uid());

-- Storage recommendation:
-- private bucket path: inspection-evidence/{vehicle_id}/{report_id}/motorcycle/{uuid}.{ext}
-- use short-lived signed URLs and strip EXIF GPS by default.
