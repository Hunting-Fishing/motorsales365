-- PRIVATE UNAPPLIED CANDIDATE: not a migration, hosted change or applied grant.
-- Review current catalog correspondence, permissions and release/recovery gates before adoption.
-- Global non-personal option names only. No owner/admin UI or ordinary-role write policy is proposed.
-- IDs and human names are stable values; do not automatically rename names already stored in listings.
-- Brands preserve the 17 real names in src/data/vehicles.ts HEAVY_EQUIPMENT_MAKES.
-- Its final "Other" is an entry affordance, not an equipment brand, and is not seeded here.
-- Attachments are only the listing editor's existing examples: bucket, fork, hammer.
-- These options make no equipment compatibility, safety, certification or fitment claim.

BEGIN;

CREATE TABLE public.equipment_brands (
  id text PRIMARY KEY CHECK (length(id) <= 80 AND id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100 AND name = btrim(name)),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX equipment_brands_name_ci ON public.equipment_brands (lower(name));

CREATE TABLE public.equipment_attachments (
  id text PRIMARY KEY CHECK (length(id) <= 80 AND id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100 AND name = btrim(name)),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX equipment_attachments_name_ci ON public.equipment_attachments (lower(name));

INSERT INTO public.equipment_brands (id, name, sort_order) VALUES
  ('caterpillar', 'Caterpillar', 10),
  ('komatsu', 'Komatsu', 20),
  ('hitachi', 'Hitachi', 30),
  ('kobelco', 'Kobelco', 40),
  ('volvo-ce', 'Volvo CE', 50),
  ('doosan', 'Doosan', 60),
  ('hyundai-ce', 'Hyundai CE', 70),
  ('jcb', 'JCB', 80),
  ('case-ce', 'Case CE', 90),
  ('john-deere', 'John Deere', 100),
  ('bobcat', 'Bobcat', 110),
  ('toyota-industrial', 'Toyota Industrial', 120),
  ('mitsubishi-forklift', 'Mitsubishi Forklift', 130),
  ('kubota', 'Kubota', 140),
  ('sany', 'Sany', 150),
  ('xcmg', 'XCMG', 160),
  ('liugong', 'LiuGong', 170);

INSERT INTO public.equipment_attachments (id, name, sort_order) VALUES
  ('bucket', 'Bucket', 10),
  ('fork', 'Fork', 20),
  ('hammer', 'Hammer', 30);

ALTER TABLE public.equipment_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_brands FORCE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_attachments FORCE ROW LEVEL SECURITY;

CREATE POLICY equipment_brands_active_read ON public.equipment_brands
  FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY equipment_attachments_active_read ON public.equipment_attachments
  FOR SELECT TO anon, authenticated USING (is_active = true);

-- Proposed table-local privileges only. Existing private tables, roles and schema grants are untouched.
REVOKE ALL ON TABLE public.equipment_brands, public.equipment_attachments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.equipment_brands, public.equipment_attachments TO anon, authenticated;

COMMIT;
