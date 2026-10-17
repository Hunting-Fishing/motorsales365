import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Package, MapPin } from "lucide-react";
import { SiteLayout } from "@/components/site-layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { listMyNetworkInquiries, type NetworkInquiryStatus } from "@/lib/network-stock.functions";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";

export const Route = createFileRoute("/_authenticated/parts/my-requests")({
  head: () => ({
    meta: [
      { title: "My part requests — 365 Motor Sales" },
      {
        name: "description",
        content: "Track the parts you requested from shops in the 365 network.",
      },
    ],
  }),
  component: MyRequestsPage,
});

const STATUS_LABEL: Record<NetworkInquiryStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  fulfilled: "Fulfilled",
  closed: "Closed",
};

const STATUS_VARIANT: Record<
  NetworkInquiryStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "default",
  accepted: "secondary",
  rejected: "destructive",
  fulfilled: "outline",
  closed: "outline",
};

function MyRequestsPage() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" && user.id.trim() ? user.id : null;
  if (loading || !accountId) {
    return (
      <MyRequestsFrame>
        <Card className="p-6 text-sm text-muted-foreground">
          {loading ? "Loading…" : "Sign in to view your part requests."}
        </Card>
      </MyRequestsFrame>
    );
  }
  return <MyRequestsReader key={accountId} accountId={accountId} />;
}

type InquiryRows = Awaited<ReturnType<typeof listMyNetworkInquiries>>;

function isInquiryRows(value: unknown): value is InquiryRows {
  const optionalText = (text: unknown) => text == null || typeof text === "string";
  return (
    Array.isArray(value) &&
    value.every((row) => {
      if (
        !row ||
        typeof row !== "object" ||
        Array.isArray(row) ||
        !Object.prototype.hasOwnProperty.call(row, "id") ||
        typeof row.id !== "string" ||
        !row.id.trim() ||
        typeof row.part_name !== "string" ||
        ![row.sku, row.status, row.fulfilled_message, row.response_note].every(optionalText)
      )
        return false;
      const business = row.businesses;
      return (
        business == null ||
        (typeof business === "object" &&
          !Array.isArray(business) &&
          typeof business.slug === "string" &&
          !!business.slug.trim() &&
          typeof business.name === "string" &&
          optionalText(business.city) &&
          optionalText(business.province))
      );
    })
  );
}

function MyRequestsFrame({ children }: { children: ReactNode }) {
  return (
    <SiteLayout>
      <section className="container mx-auto max-w-4xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">My part requests</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Live status from every 365 network shop you've contacted.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/parts/network">Search network stock</Link>
          </Button>
        </div>
        {children}
      </section>
    </SiteLayout>
  );
}

function MyRequestsReader({ accountId }: { accountId: string }) {
  const qc = useQueryClient();
  const loadFn = useServerFn(listMyNetworkInquiries);
  const alive = usePrivateScopeAlive();
  const readerId = useId();
  const generation = useRef(0);
  const queryKey = useMemo(
    () => ["my-network-inquiries", accountId, readerId] as const,
    [accountId, readerId],
  );
  const queryHash = hashKey(queryKey);

  const q = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!alive.current || signal.aborted)
        throw new Error("Your part requests could not be loaded.");
      const result = await loadFn({ signal });
      if (!isInquiryRows(result) || !alive.current || signal.aborted)
        throw new Error("Your part requests could not be loaded.");
      return result;
    },
    ...privateReadOptions,
  });
  const fresh = usePrivateReadReady(qc, queryKey, q);
  const readState = useSyncExternalStore(
    useCallback(
      (notify) =>
        qc.getQueryCache().subscribe((event) => {
          if (event.query.queryHash === queryHash) notify();
        }),
      [qc, queryHash],
    ),
    () => qc.getQueryState<InquiryRows>(queryKey),
    () => undefined,
  );
  const ready = fresh && isInquiryRows(q.data) && hasCurrentPrivateRead(qc, queryKey, q.data);
  const isCurrent = () =>
    alive.current &&
    ready &&
    qc.getQueryState(queryKey) === readState &&
    hasCurrentPrivateRead(qc, queryKey, q.data);
  const guardNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isCurrent()) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const canRefresh = readState?.fetchStatus === "idle";
  const refresh = () => {
    if (!alive.current || qc.getQueryState(queryKey) !== readState || !canRefresh) return;
    void q.refetch({ cancelRefetch: false }).catch(() => undefined);
  };

  useLayoutEffect(() => {
    const lease = {
      active: true,
      registering: true,
      removed: false,
      dirty: false,
      draining: false,
    };
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let unsubscribe: (() => void) | undefined;
    const current = () => lease.active && alive.current;
    const removeOwned = () => {
      if (current() || lease.registering || lease.removed || !channel) return;
      lease.removed = true;
      try {
        void Promise.resolve(supabase.removeChannel(channel)).catch(() => undefined);
      } catch {
        // One owned removal attempt only; never remove unrelated channels.
      }
    };
    const drain = () => {
      if (
        !current() ||
        !lease.dirty ||
        lease.draining ||
        qc.getQueryState(queryKey)?.fetchStatus !== "idle"
      )
        return;
      lease.dirty = false;
      lease.draining = true;
      try {
        void qc
          .invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false })
          .catch(() => undefined)
          .finally(() => {
            lease.draining = false;
            if (current()) drain();
          });
      } catch {
        lease.draining = false;
        // Do not retry a thrown dispatch automatically.
      }
    };
    const retire = () => {
      lease.active = false;
      lease.dirty = false;
      const ownedUnsubscribe = unsubscribe;
      unsubscribe = undefined;
      try {
        ownedUnsubscribe?.();
      } catch {
        // The owned subscription is retired before its one cleanup attempt.
      }
      removeOwned();
    };
    try {
      unsubscribe = qc.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) drain();
      });
      if (!current()) retire();
      if (current())
        channel = supabase.channel(`my-inq-${accountId}-${readerId}-${++generation.current}`);
      if (current() && channel)
        channel.on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "network_part_inquiries",
            filter: `requester_user_id=eq.${accountId}`,
          },
          () => {
            if (!current()) return;
            lease.dirty = true;
            drain();
          },
        );
      if (current() && channel) channel.subscribe();
    } catch {
      retire();
      // No automatic resubscribe; current reads remain available independently.
    } finally {
      lease.registering = false;
      if (!current()) retire();
      removeOwned();
    }
    return retire;
  }, [accountId, alive, qc, queryHash, queryKey, readerId]);

  const rows = ready ? q.data! : [];

  return (
    <MyRequestsFrame>
      {ready ? (
        rows.length === 0 ? (
          <Card className="p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">No requests yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              When you request a part from a shop, it'll show up here with live status.
            </p>
            <Button asChild className="mt-4">
              <Link to="/parts/network">Browse network stock</Link>
            </Button>
          </Card>
        ) : (
          <MyRequestsRows rows={rows} guardNavigation={guardNavigation} />
        )
      ) : q.isPending || !q.isFetchedAfterMount || readState?.fetchStatus !== "idle" ? (
        <Card className="p-6 text-sm text-muted-foreground">Loading…</Card>
      ) : q.isError || (fresh && !isInquiryRows(q.data)) ? (
        <Card role="alert" className="p-6 text-sm">
          <p>Your part requests could not be loaded.</p>
          <Button className="mt-3" variant="outline" onClick={refresh} disabled={!canRefresh}>
            Retry
          </Button>
        </Card>
      ) : (
        <Card className="p-6 text-sm">
          <p>Refresh your part requests to continue.</p>
          <Button className="mt-3" variant="outline" onClick={refresh} disabled={!canRefresh}>
            Refresh
          </Button>
        </Card>
      )}
    </MyRequestsFrame>
  );
}

function MyRequestsRows({
  rows,
  guardNavigation,
}: {
  rows: InquiryRows;
  guardNavigation: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <div className="space-y-3">
      {rows.map((r: any) => {
        const status = (r.status ?? "pending") as NetworkInquiryStatus;
        const biz = r.businesses;
        return (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">
                  {r.part_name}
                  {r.sku && (
                    <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      SKU {r.sku}
                    </span>
                  )}
                </p>
                {biz && (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    <Link
                      to="/b/$slug"
                      params={{ slug: biz.slug }}
                      className="hover:underline"
                      onClick={guardNavigation}
                      onAuxClick={guardNavigation}
                    >
                      {biz.name}
                    </Link>
                    {(biz.city || biz.province) && (
                      <span className="ml-2 inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {[biz.city, biz.province].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  Qty {Number(r.quantity)} · Requested {new Date(r.created_at).toLocaleDateString()}
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[status]} className="capitalize">
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            {r.reserved_quantity && r.reserved_until && new Date(r.reserved_until) > new Date() && (
              <div className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                <p className="text-[10px] uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  Stock reserved for you
                </p>
                <p className="mt-1">
                  <span className="font-semibold">{Number(r.reserved_quantity)}</span> unit
                  {Number(r.reserved_quantity) === 1 ? "" : "s"} held until{" "}
                  <span className="font-semibold">
                    {new Date(r.reserved_until).toLocaleString()}
                  </span>
                  . Please confirm with the shop before the window closes.
                </p>
              </div>
            )}
            {(r.fulfilled_price != null ||
              r.fulfilled_quantity != null ||
              r.fulfilled_eta ||
              r.fulfilled_message) && (
              <div className="mt-3 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
                <p className="text-[10px] uppercase tracking-wide text-primary">
                  Fulfillment update
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {r.fulfilled_price != null && (
                    <span>
                      <span className="text-muted-foreground">Price:</span>{" "}
                      <span className="font-semibold">
                        ₱{Number(r.fulfilled_price).toLocaleString()}
                      </span>
                    </span>
                  )}
                  {r.fulfilled_quantity != null && (
                    <span>
                      <span className="text-muted-foreground">Qty:</span>{" "}
                      <span className="font-semibold">{Number(r.fulfilled_quantity)}</span>
                    </span>
                  )}
                  {r.fulfilled_eta && (
                    <span>
                      <span className="text-muted-foreground">ETA:</span>{" "}
                      <span className="font-semibold">
                        {new Date(r.fulfilled_eta).toLocaleString()}
                      </span>
                    </span>
                  )}
                </div>
                {r.fulfilled_message && <p className="mt-2">{r.fulfilled_message}</p>}
              </div>
            )}
            {r.response_note && (
              <div className="mt-3 rounded-md border bg-muted/40 p-3 text-sm">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Shop reply
                </p>
                <p className="mt-1">{r.response_note}</p>
              </div>
            )}
            {r.responded_at && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Updated {new Date(r.responded_at).toLocaleString()}
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
