-- 365 Motor Sales: VIN-linked inspections and vehicle history
-- Assumptions: public.profiles(id uuid), public.vehicles(id uuid, owner_id uuid, vin text)
-- Adapt foreign keys to your existing table names before running.

create extension if not exists pgcrypto;

create type public.inspection_report_type as enum (
  'PRE_LISTING','PRE_SERVICE','PRE_DETAIL','POST_REPAIR','OWNER_UPDATE'
);
create type public.inspection_status as enum ('GOOD','WATCH','BAD','NA');
create type public.verification_level as enum ('SYSTEM_GENERATED','OWNER_REPORTED','SHOP_REPORTED','365_VERIFIED');
create type public.vehicle_event_type as enum (
  'INSPECTION','WORK_ORDER','PART_INSTALLED','MAINTENANCE','ODOMETER','DAMAGE','OWNERSHIP','CORRECTION'
);

create table if not exists public.inspection_templates (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  version integer not null default 1,
  name text not null,
  report_type public.inspection_report_type not null,
  definition jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(code,version)
);

create table if not exists public.inspection_reports (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique default ('365-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  template_id uuid references public.inspection_templates(id) on delete restrict,
  report_type public.inspection_report_type not null,
  verification public.verification_level not null default 'OWNER_REPORTED',
  created_by uuid not null references public.profiles(id) on delete restrict,
  shop_profile_id uuid references public.profiles(id) on delete set null,
  related_work_order_id uuid,
  inspection_started_at timestamptz not null default now(),
  inspection_completed_at timestamptz,
  odometer numeric(12,1) not null check (odometer >= 0),
  odometer_unit text not null default 'km' check (odometer_unit in ('km','mi','hours')),
  location_text text,
  executive_summary text,
  immediate_actions text,
  maintenance_actions text,
  limitations text,
  authorization_status text,
  condition_score smallint check (condition_score between 0 and 100),
  safety_flag boolean not null default false,
  finalized boolean not null default false,
  finalized_at timestamptz,
  final_payload jsonb,
  final_hash text,
  supersedes_report_id uuid references public.inspection_reports(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint finalized_has_payload check (not finalized or (finalized_at is not null and final_payload is not null and final_hash is not null))
);

create table if not exists public.inspection_items (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.inspection_reports(id) on delete cascade,
  section_code text not null,
  item_code text not null,
  item_label text not null,
  status public.inspection_status,
  measurement_value numeric,
  measurement_text text,
  measurement_unit text,
  technician_note text,
  recommendation text,
  safety_critical boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(report_id,item_code)
);

create table if not exists public.inspection_media (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.inspection_reports(id) on delete cascade,
  inspection_item_id uuid references public.inspection_items(id) on delete set null,
  storage_path text not null,
  media_type text not null check (media_type in ('PHOTO','VIDEO','DOCUMENT','SIGNATURE','SCAN')),
  view_label text,
  caption text,
  captured_at timestamptz,
  latitude numeric(9,6),
  longitude numeric(9,6),
  sha256 text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.inspection_damage_markers (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.inspection_reports(id) on delete cascade,
  view_code text not null default 'TOP',
  x_percent numeric(5,2) not null check (x_percent between 0 and 100),
  y_percent numeric(5,2) not null check (y_percent between 0 and 100),
  category text not null,
  severity text not null check (severity in ('NOTE','MINOR','MAJOR')),
  note text,
  media_id uuid references public.inspection_media(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.vehicle_events (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  event_type public.vehicle_event_type not null,
  occurred_at timestamptz not null,
  odometer numeric(12,1),
  odometer_unit text check (odometer_unit in ('km','mi','hours')),
  title text not null,
  summary text,
  source_type text not null,
  source_id uuid,
  verification public.verification_level not null default 'OWNER_REPORTED',
  public_visibility boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_inspection_reports_vehicle_date on public.inspection_reports(vehicle_id, inspection_completed_at desc);
create index if not exists idx_inspection_items_report_status on public.inspection_items(report_id,status);
create index if not exists idx_vehicle_events_vehicle_date on public.vehicle_events(vehicle_id,occurred_at desc);
create index if not exists idx_vehicle_events_source on public.vehicle_events(source_type,source_id);

create or replace function public.compute_inspection_score(p_report_id uuid)
returns integer language sql stable as $$
  select case when count(*) filter (where status <> 'NA') = 0 then null
    else round(sum(case status when 'GOOD' then 100 when 'WATCH' then 60 when 'BAD' then 10 else 0 end)::numeric /
      count(*) filter (where status <> 'NA'))::integer end
  from public.inspection_items where report_id=p_report_id and status is not null;
$$;

create or replace function public.finalize_inspection_report(p_report_id uuid, p_payload jsonb)
returns public.inspection_reports
language plpgsql security definer set search_path=public as $$
declare r public.inspection_reports; v_hash text; v_score integer; v_safety boolean;
begin
  select * into r from public.inspection_reports where id=p_report_id for update;
  if r.id is null then raise exception 'Report not found'; end if;
  if r.finalized then raise exception 'Report is already finalized'; end if;
  if auth.uid() <> r.created_by then raise exception 'Not permitted'; end if;

  if not exists(select 1 from public.inspection_items where report_id=p_report_id and status='GOOD') then
    raise exception 'Report has no completed checkpoints';
  end if;
  if exists(
    select 1 from public.inspection_items i
    where i.report_id=p_report_id and i.status='BAD'
      and (coalesce(length(trim(i.technician_note)),0)=0
           or not exists(select 1 from public.inspection_media m where m.inspection_item_id=i.id))
  ) then raise exception 'Every immediate finding requires a note and photo'; end if;

  v_score:=public.compute_inspection_score(p_report_id);
  select exists(select 1 from public.inspection_items where report_id=p_report_id and status='BAD' and safety_critical) into v_safety;
  v_hash:=encode(digest(convert_to(p_payload::text,'UTF8'),'sha256'),'hex');

  update public.inspection_reports set finalized=true, finalized_at=now(), inspection_completed_at=coalesce(inspection_completed_at,now()),
    final_payload=p_payload, final_hash=v_hash, condition_score=v_score, safety_flag=v_safety, updated_at=now()
  where id=p_report_id returning * into r;

  insert into public.vehicle_events(vehicle_id,event_type,occurred_at,odometer,odometer_unit,title,summary,source_type,source_id,verification,public_visibility,payload,created_by)
  values(r.vehicle_id,'INSPECTION',r.inspection_completed_at,r.odometer,r.odometer_unit,
    r.report_type::text || ' inspection', r.executive_summary,'inspection_report',r.id,r.verification,
    (r.report_type in ('PRE_LISTING','POST_REPAIR')), jsonb_build_object('report_id',r.id,'public_id',r.public_id,'score',v_score,'safety_flag',v_safety),r.created_by);
  return r;
end $$;

-- Prevent mutation of finalized reports. Corrections must be appended as new reports/events.
create or replace function public.block_finalized_report_mutation()
returns trigger language plpgsql as $$
begin
  if old.finalized then raise exception 'Finalized inspection reports are immutable. Create a correction event.'; end if;
  new.updated_at=now(); return new;
end $$;

drop trigger if exists trg_block_finalized_report_mutation on public.inspection_reports;
create trigger trg_block_finalized_report_mutation before update on public.inspection_reports
for each row execute function public.block_finalized_report_mutation();

alter table public.inspection_reports enable row level security;
alter table public.inspection_items enable row level security;
alter table public.inspection_media enable row level security;
alter table public.inspection_damage_markers enable row level security;
alter table public.vehicle_events enable row level security;

-- Draft owners and assigned shops can read/write drafts. Vehicle owners can read finalized history.
create policy inspection_reports_select on public.inspection_reports for select using (
  created_by=auth.uid() or shop_profile_id=auth.uid() or exists(select 1 from public.vehicles v where v.id=vehicle_id and v.owner_id=auth.uid())
);
create policy inspection_reports_insert on public.inspection_reports for insert with check (created_by=auth.uid());
create policy inspection_reports_update on public.inspection_reports for update using (created_by=auth.uid() and not finalized) with check (created_by=auth.uid() and not finalized);

create policy inspection_items_all on public.inspection_items for all using (
  exists(select 1 from public.inspection_reports r where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized)
) with check (
  exists(select 1 from public.inspection_reports r where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized)
);
create policy inspection_items_select on public.inspection_items for select using (
  exists(select 1 from public.inspection_reports r join public.vehicles v on v.id=r.vehicle_id where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid() or v.owner_id=auth.uid()))
);

create policy inspection_media_all on public.inspection_media for all using (
  exists(select 1 from public.inspection_reports r where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized)
) with check (created_by=auth.uid());
create policy inspection_media_select on public.inspection_media for select using (
  exists(select 1 from public.inspection_reports r join public.vehicles v on v.id=r.vehicle_id where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid() or v.owner_id=auth.uid()))
);

create policy damage_markers_all on public.inspection_damage_markers for all using (
  exists(select 1 from public.inspection_reports r where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized)
) with check (
  exists(select 1 from public.inspection_reports r where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized)
);

create policy vehicle_events_select on public.vehicle_events for select using (
  public_visibility or exists(select 1 from public.vehicles v where v.id=vehicle_id and v.owner_id=auth.uid()) or created_by=auth.uid()
);
create policy vehicle_events_insert on public.vehicle_events for insert with check (created_by=auth.uid());

-- Storage recommendation:
-- private bucket: inspection-evidence/{vehicle_id}/{report_id}/{uuid}.jpg
-- serve with short-lived signed URLs; never make customer evidence buckets public.
