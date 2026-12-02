-- 365 Motor Sales — Detailing / Car Wash extension
-- Run after reconciling the core inspection schema with the existing project.
-- Assumes public.inspection_reports, public.inspection_items, public.inspection_media,
-- public.vehicle_events, public.profiles and public.vehicles already exist.
-- Adapt appointment/work-order foreign keys to the project's actual table names.

create extension if not exists pgcrypto;

do $$ begin
  create type public.detailing_visit_status as enum (
    'DRAFT','AWAITING_CUSTOMER','MANAGER_REVIEW','AUTHORIZED','IN_SERVICE','COMPLETED','CANCELLED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.detailing_line_status as enum (
    'REQUESTED','RECOMMENDED','AUTHORIZED','DECLINED','COMPLETED','NOT_COMPLETED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.detailing_risk_severity as enum ('INFO','EXISTING','LIMIT','STOP');
exception when duplicate_object then null; end $$;

create table if not exists public.detailing_visits (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.inspection_reports(id) on delete cascade,
  appointment_id uuid,
  work_order_id uuid,
  status public.detailing_visit_status not null default 'DRAFT',
  form_type text not null default 'pre_detail'
    check (form_type in ('pre_detail','pre_wash','damage_ack','rewash_review')),
  service_location text,
  check_in_at timestamptz not null default now(),
  promised_at timestamptz,
  vehicle_category text,
  exterior_finish text,
  roof_type text,
  powertrain text,
  wash_method text,
  interior_material text,
  has_wrap_ppf boolean,
  has_ceramic boolean,
  has_tint boolean,
  fuel_or_charge_level text,
  key_tag text,
  keys_received integer not null default 1 check (keys_received >= 0),
  release_method text,
  currency char(3) not null default 'PHP',
  authorization_increase_limit numeric(12,2) not null default 0 check (authorization_increase_limit >= 0),
  preliminary_total numeric(12,2) not null default 0 check (preliminary_total >= 0),
  customer_priorities text,
  customer_disclosures text,
  product_instructions text,
  excluded_areas text,
  service_limitations text,
  expected_results text,
  recommendations text,
  manager_notes text,
  manager_review_required boolean not null default false,
  manager_reviewed_by uuid references public.profiles(id),
  manager_reviewed_at timestamptz,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.detailing_service_lines (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.detailing_visits(id) on delete cascade,
  service_code text not null,
  service_name text not null,
  category text,
  status public.detailing_line_status not null default 'REQUESTED',
  requested_by_customer boolean not null default true,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  authorized_price numeric(12,2),
  final_price numeric(12,2),
  limitations text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(visit_id, service_code)
);

create table if not exists public.detailing_authorizations (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.detailing_visits(id) on delete cascade,
  authorization_code text not null,
  accepted boolean not null default false,
  statement_version text not null,
  statement_text text not null,
  signer_profile_id uuid references public.profiles(id),
  signer_name text,
  signature_media_id uuid references public.inspection_media(id) on delete set null,
  signed_at timestamptz,
  ip_address inet,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  unique(visit_id, authorization_code)
);

create table if not exists public.detailing_risk_flags (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.detailing_visits(id) on delete cascade,
  inspection_item_id uuid references public.inspection_items(id) on delete set null,
  flag_code text not null,
  severity public.detailing_risk_severity not null,
  title text not null,
  note text,
  evidence_reference text,
  manager_review_required boolean not null default false,
  resolved boolean not null default false,
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  resolution_note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_detailing_visits_status_checkin
  on public.detailing_visits(status, check_in_at desc);
create index if not exists idx_detailing_visits_work_order
  on public.detailing_visits(work_order_id);
create index if not exists idx_detailing_service_lines_visit
  on public.detailing_service_lines(visit_id, status);
create index if not exists idx_detailing_risk_flags_visit
  on public.detailing_risk_flags(visit_id, severity, resolved);

create or replace function public.detailing_recalculate_total(p_visit_id uuid)
returns numeric
language sql
stable
as $$
  select coalesce(sum(
    case when status in ('REQUESTED','AUTHORIZED','COMPLETED')
      then coalesce(authorized_price, unit_price * quantity)
      else 0 end
  ),0)::numeric(12,2)
  from public.detailing_service_lines
  where visit_id = p_visit_id;
$$;

create or replace function public.detailing_requires_manager_review(p_visit_id uuid)
returns boolean
language sql
stable
as $$
  select exists(
    select 1 from public.detailing_risk_flags
    where visit_id=p_visit_id and severity='STOP' and not resolved
  ) or exists(
    select 1 from public.detailing_service_lines
    where visit_id=p_visit_id and service_code='biohazard'
      and status in ('REQUESTED','AUTHORIZED')
  );
$$;

create or replace function public.finalize_detailing_visit(
  p_visit_id uuid,
  p_payload jsonb
)
returns public.detailing_visits
language plpgsql
security definer
set search_path=public
as $$
declare
  v_visit public.detailing_visits;
  v_report public.inspection_reports;
  v_total numeric(12,2);
  v_requires_manager boolean;
  v_required_auth text[] := array[
    'MOVE_VEHICLE','CONDITION_PHOTOS','PREEXISTING_CONDITION','RESULT_LIMITATIONS',
    'SPECIALTY_FINISH','ADDITIONAL_LABOR','PERSONAL_PROPERTY','BALANCED_RESPONSIBILITY'
  ];
begin
  select * into v_visit from public.detailing_visits where id=p_visit_id for update;
  if v_visit.id is null then raise exception 'Detailing visit not found'; end if;

  select * into v_report from public.inspection_reports where id=v_visit.report_id for update;
  if v_report.finalized then raise exception 'Parent inspection report is already finalized'; end if;

  if not exists(select 1 from public.detailing_service_lines where visit_id=p_visit_id) then
    raise exception 'At least one service line is required';
  end if;

  if exists(
    select 1 from public.inspection_items i
    where i.report_id=v_visit.report_id
      and i.status is null
  ) then raise exception 'Required inspection checkpoints remain unanswered'; end if;

  if exists(
    select 1 from public.detailing_risk_flags r
    where r.visit_id=p_visit_id and r.severity='STOP'
      and (coalesce(length(trim(r.note)),0)=0
           or coalesce(length(trim(r.evidence_reference)),0)=0)
  ) then raise exception 'STOP risks require a note and evidence reference'; end if;

  if exists(
    select 1 from unnest(v_required_auth) a(code)
    where not exists(
      select 1 from public.detailing_authorizations d
      where d.visit_id=p_visit_id and d.authorization_code=a.code
        and d.accepted and d.signed_at is not null
    )
  ) then raise exception 'Required customer authorizations are incomplete'; end if;

  v_requires_manager:=public.detailing_requires_manager_review(p_visit_id);
  if v_requires_manager and (
    v_visit.manager_reviewed_by is null or v_visit.manager_reviewed_at is null
  ) then raise exception 'Manager review is required'; end if;

  v_total:=public.detailing_recalculate_total(p_visit_id);

  update public.detailing_visits
  set preliminary_total=v_total,
      status='AUTHORIZED',
      manager_review_required=v_requires_manager,
      locked_at=now(),
      updated_at=now()
  where id=p_visit_id
  returning * into v_visit;

  -- The core finalizer hashes the canonical payload, locks the report,
  -- and creates the VIN/chassis vehicle-history event.
  perform public.finalize_inspection_report(v_visit.report_id,p_payload);

  return v_visit;
end $$;

create or replace function public.block_locked_detailing_mutation()
returns trigger
language plpgsql
as $$
begin
  if old.locked_at is not null then
    raise exception 'Finalized detailing visits are immutable. Create an addendum.';
  end if;
  new.updated_at=now();
  return new;
end $$;

drop trigger if exists trg_detailing_visit_lock on public.detailing_visits;
create trigger trg_detailing_visit_lock
before update on public.detailing_visits
for each row execute function public.block_locked_detailing_mutation();

alter table public.detailing_visits enable row level security;
alter table public.detailing_service_lines enable row level security;
alter table public.detailing_authorizations enable row level security;
alter table public.detailing_risk_flags enable row level security;

-- Reconcile role helper functions with the project's actual authorization model.
create policy detailing_visits_select on public.detailing_visits
for select using (
  exists(
    select 1
    from public.inspection_reports r
    join public.vehicles v on v.id=r.vehicle_id
    where r.id=report_id
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid() or v.owner_id=auth.uid())
  )
);

create policy detailing_visits_insert on public.detailing_visits
for insert with check (
  exists(
    select 1 from public.inspection_reports r
    where r.id=report_id and r.created_by=auth.uid() and not r.finalized
  )
);

create policy detailing_visits_update on public.detailing_visits
for update using (
  locked_at is null and exists(
    select 1 from public.inspection_reports r
    where r.id=report_id and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid()) and not r.finalized
  )
) with check (locked_at is null);

create policy detailing_lines_all on public.detailing_service_lines
for all using (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    where d.id=visit_id and d.locked_at is null
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid())
  )
) with check (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    where d.id=visit_id and d.locked_at is null
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid())
  )
);

create policy detailing_authorizations_select on public.detailing_authorizations
for select using (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    join public.vehicles v on v.id=r.vehicle_id
    where d.id=visit_id
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid() or v.owner_id=auth.uid())
  )
);

create policy detailing_authorizations_insert on public.detailing_authorizations
for insert with check (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    where d.id=visit_id and d.locked_at is null
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid())
  )
);

create policy detailing_risks_all on public.detailing_risk_flags
for all using (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    where d.id=visit_id and d.locked_at is null
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid())
  )
) with check (
  exists(
    select 1 from public.detailing_visits d
    join public.inspection_reports r on r.id=d.report_id
    where d.id=visit_id and d.locked_at is null
      and (r.created_by=auth.uid() or r.shop_profile_id=auth.uid())
  )
);

-- Storage:
-- private bucket: inspection-evidence/{vehicle_id}/{report_id}/{uuid}.{ext}
-- signatures and raw photos remain private; public listings receive only explicitly sanitized summaries.
