import { toast } from "sonner";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { hashKey, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getVehicleHistory, setVehicleHistoryVisibility } from "@/lib/vehicle-history.functions";

// Like the receipt panel, observe invalidation itself: with staleTime0 a query
// can be invalidated without an immediately changed QueryObserver result.
function useReadInvalidation(client: QueryClient, key: readonly unknown[]) {
  const queryHash = hashKey(key);
  return useSyncExternalStore(
    (notify) =>
      client.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) notify();
      }),
    () => client.getQueryCache().get(queryHash)?.state.isInvalidated ?? false,
    () => false,
  );
}

export function VehicleHistoryTimeline({ vehicleId }: { vehicleId: string }) {
  const { user, loading } = useAuth();
  if (loading || !user) return null;
  return (
    <PrivateVehicleHistory
      key={`${user.id}:${vehicleId}`}
      accountId={user.id}
      vehicleId={vehicleId}
    />
  );
}

function PrivateVehicleHistory({ accountId, vehicleId }: { accountId: string; vehicleId: string }) {
  const fetchFn = useServerFn(getVehicleHistory);
  const sharingFn = useServerFn(setVehicleHistoryVisibility);
  const qc = useQueryClient();
  const key = ["vehicle-history", accountId, vehicleId];
  const alive = useRef(false);
  const sharing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchFn({ data: { vehicleId }, signal }),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    placeholderData: undefined,
    retry: false,
  });
  const invalidated = useReadInvalidation(qc, key);
  const checking =
    refreshing ||
    (invalidated && !query.isError) ||
    query.isFetching ||
    query.isPending ||
    !query.isFetchedAfterMount;
  const rows = !checking && query.isSuccess ? query.data : null;
  const refresh = async () => {
    setRefreshing(true);
    try {
      await query.refetch();
    } finally {
      if (alive.current) setRefreshing(false);
    }
  };
  const changeSharing = async (id: string, publicSummary: boolean) => {
    const current = qc.getQueryState(key);
    // The rendered row alone is not a current read witness: invalidation or a
    // new request can occur before React commits its replacement UI.
    if (
      !alive.current ||
      sharing.current ||
      checking ||
      current?.isInvalidated ||
      current?.fetchStatus !== "idle" ||
      current.status !== "success" ||
      current.data !== rows ||
      !rows?.some((entry) => entry.id === id)
    )
      return;
    sharing.current = true;
    setBusy(true);
    try {
      await sharingFn({ data: { id, publicSummary } });
      if (!alive.current) return;
      void qc.invalidateQueries({ queryKey: ["vehicle-history"] });
      void qc.invalidateQueries({ queryKey: ["vehicle-receipts"] });
    } catch {
      if (alive.current) toast.error("Could not update history sharing.");
    } finally {
      sharing.current = false;
      if (alive.current) setBusy(false);
    }
  };
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">365 vehicle history</h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={refreshing || query.isFetching || query.isPending || busy}
          onClick={() => void refresh()}
        >
          Refresh history
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Purchases, installations and workshop entries for this vehicle. Owner entries and shop
        attestations are labeled separately.
      </p>
      {checking ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading vehicle history…
        </p>
      ) : query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load vehicle history.
        </p>
      ) : null}
      {rows?.map((e) => (
        <div key={e.id} className="border-l-2 border-primary/40 pl-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <b>{e.title}</b>
            <Badge variant="outline">
              {e.verification_status === "customer_entered"
                ? "Owner entered"
                : e.verification_status === "business_attested"
                  ? "Shop attested"
                  : "365 verified"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {e.occurred_at.slice(0, 10)} · {e.event_type.replaceAll("_", " ")}
            {e.odometer_km !== null ? ` · ${e.odometer_km.toLocaleString()} km` : ""}
          </p>
          <p>{e.summary}</p>
          <label className="mt-1 flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={Boolean(e.public_summary_allowed)}
              disabled={busy}
              onChange={(ev) => void changeSharing(e.id, ev.target.checked)}
            />{" "}
            Share this history summary on public ride/passport
          </label>
        </div>
      ))}
      {rows?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No history events yet. Confirm a receipt or record an installation to begin.
        </p>
      )}
    </section>
  );
}
