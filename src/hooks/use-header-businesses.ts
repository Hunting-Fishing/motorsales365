import { useCallback, useSyncExternalStore, type MouseEvent } from "react";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";

type MyBiz = { id: string; name: string; type_slug: string | null };
type BusinessSetup = {
  needed: boolean;
  kind: string | null;
  kindLabel: string | null;
  name: string | null;
};
type HeaderBusinesses = { list: MyBiz[]; setup: BusinessSetup };
const EMPTY_SETUP: BusinessSetup = { needed: false, kind: null, kindLabel: null, name: null };

function kindToLabel(k: string | null): string | null {
  if (!k) return null;
  return k
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function isBusinessList(value: unknown): value is MyBiz[] {
  return (
    Array.isArray(value) &&
    value.every(
      (row) =>
        row &&
        typeof row.id === "string" &&
        row.id.trim().length > 0 &&
        typeof row.name === "string" &&
        (row.type_slug === null || typeof row.type_slug === "string"),
    )
  );
}

function isProfile(value: unknown): value is {
  seller_type?: string | null;
  business_kind?: string | null;
  business_name?: string | null;
} | null {
  if (value === null) return true;
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return ["seller_type", "business_kind", "business_name"].every((key) => {
    const field = (value as Record<string, unknown>)[key];
    return field == null || typeof field === "string";
  });
}

function isHeaderBusinesses(value: unknown): value is HeaderBusinesses {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<HeaderBusinesses>;
  return (
    isBusinessList(data.list) &&
    !!data.setup &&
    typeof data.setup.needed === "boolean" &&
    [data.setup.kind, data.setup.kindLabel, data.setup.name].every(
      (field) => field === null || typeof field === "string",
    )
  );
}

// This hook is mounted under SiteHeader's committed account/loading key.
// Its witnesses guard client display/navigation only, never server authority.
export function useHeaderBusinesses(userId: string | undefined, loading: boolean) {
  const client = useQueryClient();
  const alive = usePrivateScopeAlive();
  const enabled = !!userId && userId.trim().length > 0 && !loading;
  const queryKey = ["header-businesses", userId ?? null] as const;
  const queryHash = hashKey(queryKey);
  const query = useQuery<HeaderBusinesses>({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const [businesses, profile] = await Promise.all([
        supabase
          .from("businesses")
          .select("id,name,type_slug,status")
          .eq("owner_id", userId!)
          .in("status", ["active", "pending", "hidden"])
          .order("created_at", { ascending: false })
          .limit(6)
          .abortSignal(signal),
        (supabase as any)
          .from("profiles")
          .select("seller_type, business_kind, business_name")
          .eq("id", userId!)
          .maybeSingle()
          .abortSignal(signal),
      ]);
      if (
        businesses.error ||
        profile.error ||
        !isBusinessList(businesses.data) ||
        !isProfile(profile.data)
      ) {
        throw new Error("Could not load business links.");
      }
      const rows = businesses.data;
      const sellerType = profile.data?.seller_type;
      const kind = profile.data?.business_kind ?? null;
      const bname = profile.data?.business_name ?? null;
      return {
        list: rows,
        setup: {
          needed: sellerType === "business" && rows.length === 0,
          kind,
          kindLabel: kindToLabel(kind),
          name: bname,
        },
      };
    },
    ...privateReadOptions,
  });
  const fresh = usePrivateReadReady(client, queryKey, query);
  const ready = fresh && isHeaderBusinesses(query.data);
  const readState = useSyncExternalStore(
    useCallback(
      (notify) =>
        client.getQueryCache().subscribe((event) => {
          if (event.query.queryHash === queryHash) notify();
        }),
      [client, queryHash],
    ),
    () => client.getQueryState<HeaderBusinesses>(queryKey),
    () => undefined,
  );
  const isCurrent = () =>
    alive.current &&
    enabled &&
    ready &&
    client.getQueryState(queryKey) === readState &&
    hasCurrentPrivateRead(client, queryKey, query.data);
  const guardNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isCurrent()) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const retry = () => {
    if (
      !alive.current ||
      !enabled ||
      client.getQueryState(queryKey) !== readState ||
      readState?.fetchStatus === "fetching"
    )
      return;
    void query.refetch().catch(() => undefined);
  };
  const status: "inactive" | "loading" | "error" | "ready" = !enabled
    ? "inactive"
    : ready
      ? "ready"
      : query.isError || (fresh && !isHeaderBusinesses(query.data))
        ? "error"
        : "loading";
  return {
    list: enabled && ready ? (query.data?.list ?? []) : [],
    setup: enabled && ready ? (query.data?.setup ?? EMPTY_SETUP) : EMPTY_SETUP,
    status,
    canRetry: enabled && !ready && readState?.fetchStatus !== "fetching",
    guardNavigation,
    retry,
  };
}
