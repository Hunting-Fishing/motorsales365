import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

export type EquipmentCatalogOption = { id: string; name: string };
export type EquipmentCatalogResult = {
  brands: EquipmentCatalogOption[];
  attachments: EquipmentCatalogOption[];
};

const PUBLIC_365_URL = "https://wjxaajgvddtrxxtocxen.supabase.co";
const SELECT = "id,name,sort_order,is_active";
const LIMIT = 200;
const ERROR = "Equipment catalog could not be loaded.";
const FIELDS = ["id", "name", "sort_order", "is_active"] as const;

function publicClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (
    url !== PUBLIC_365_URL ||
    typeof key !== "string" ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
  ) {
    throw new Error(ERROR);
  }
  // Fresh anonymous client only: no browser session, JWT, cookies or admin fallback.
  // The proposed tables deliberately do not modify the existing generated database types.
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

function ownFields(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(ERROR);
  if (!keys.every((key) => Object.hasOwn(value, key))) throw new Error(ERROR);
  const source = value as Record<string, unknown>;
  return Object.fromEntries(keys.map((key) => [key, source[key]]));
}

function options(value: unknown): EquipmentCatalogOption[] {
  if (!Array.isArray(value) || value.length > LIMIT) throw new Error(ERROR);
  const ids = new Set<string>();
  const names = new Set<string>();
  return Array.from(value, (source) => {
    const row = ownFields(source, FIELDS);
    if (
      typeof row.id !== "string" ||
      row.id.length > 80 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) ||
      typeof row.name !== "string" ||
      row.name.length === 0 ||
      row.name.length > 100 ||
      row.name.trim() !== row.name ||
      typeof row.sort_order !== "number" ||
      !Number.isSafeInteger(row.sort_order) ||
      row.sort_order < 0 ||
      row.is_active !== true
    ) {
      throw new Error(ERROR);
    }
    const nameKey = row.name.toLowerCase();
    if (ids.has(row.id) || names.has(nameKey)) throw new Error(ERROR);
    ids.add(row.id);
    names.add(nameKey);
    return { id: row.id, name: row.name };
  });
}

/** Proposed public catalog tables only; failure of either read rejects the whole result. */
export const getEquipmentCatalog = createServerFn({ method: "GET" }).handler(
  async (): Promise<EquipmentCatalogResult> => {
    try {
      const client = publicClient();
      const responses = await Promise.all([
        client
          .from("equipment_brands")
          .select(SELECT)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true })
          .limit(LIMIT + 1),
        client
          .from("equipment_attachments")
          .select(SELECT)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true })
          .limit(LIMIT + 1),
      ]);
      const brands = ownFields(responses[0], ["data", "error"]);
      const attachments = ownFields(responses[1], ["data", "error"]);
      if (brands.error !== null || attachments.error !== null) throw new Error(ERROR);
      return { brands: options(brands.data), attachments: options(attachments.data) };
    } catch {
      throw new Error(ERROR);
    }
  },
);
