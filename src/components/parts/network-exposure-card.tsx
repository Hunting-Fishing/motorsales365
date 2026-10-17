import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Radio, History, ShieldCheck, ShieldAlert, Clock, Ban } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import {
  getBusinessNetworkExposure,
  setBusinessNetworkExposure,
  listNetworkExposureAudit,
  type NetworkExposureStatus,
} from "@/lib/network-stock.functions";

const STATUS_LABEL: Record<NetworkExposureStatus, string> = {
  none: "Not requested",
  pending: "Awaiting admin approval",
  approved: "Approved",
  revoked: "Revoked by admin",
};

const STATUS_ICON: Record<NetworkExposureStatus, ReactNode> = {
  none: <Radio className="h-3.5 w-3.5" />,
  pending: <Clock className="h-3.5 w-3.5" />,
  approved: <ShieldCheck className="h-3.5 w-3.5" />,
  revoked: <Ban className="h-3.5 w-3.5" />,
};

const STATUS_VARIANT: Record<
  NetworkExposureStatus,
  "secondary" | "outline" | "default" | "destructive"
> = {
  none: "outline",
  pending: "secondary",
  approved: "default",
  revoked: "destructive",
};

const ACTION_LABEL: Record<string, string> = {
  requested: "Sharing requested",
  reapplied: "Re-applied for approval",
  approved: "Approved by admin",
  rejected: "Rejected by admin",
  revoked: "Revoked by admin",
  owner_enabled: "Sharing turned on",
  owner_disabled: "Sharing turned off",
};

export function NetworkExposureCard({ businessId }: { businessId: string }) {
  const { user, loading } = useAuth();
  if (loading || !user) return null;
  return (
    <PrivateNetworkExposureCard
      key={`${user.id}:${businessId}`}
      accountId={user.id}
      businessId={businessId}
    />
  );
}

function PrivateNetworkExposureCard({
  accountId,
  businessId,
}: {
  accountId: string;
  businessId: string;
}) {
  const qc = useQueryClient();
  const loadFn = useServerFn(getBusinessNetworkExposure);
  const setFn = useServerFn(setBusinessNetworkExposure);
  const alive = usePrivateScopeAlive();
  const attempt = useRef<symbol | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  // Keep the retained business prefix so other business-local invalidations
  // still match, while never sharing private state across signed-in accounts.
  const key = ["business-exposure", businessId, accountId];
  const auditKey = ["business-exposure-audit", businessId, accountId];

  const exposure = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadFn({ data: { businessId }, signal }),
    ...privateReadOptions,
  });
  const ready = usePrivateReadReady(qc, key, exposure) && !refreshing;
  const state = ready ? exposure.data : undefined;
  const status: NetworkExposureStatus = state?.status ?? "none";
  const expose = !!state?.expose;
  const liveOnNetwork = expose && status === "approved";

  async function refresh() {
    if (!alive.current || attempt.current !== null) return;
    setRefreshing(true);
    try {
      await exposure.refetch({ cancelRefetch: false });
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }
  async function onToggle(next: boolean) {
    if (
      !alive.current ||
      attempt.current !== null ||
      !ready ||
      !hasCurrentPrivateRead(qc, key, state)
    )
      return;
    const currentAttempt = Symbol();
    attempt.current = currentAttempt;
    setBusy(true);
    try {
      const res = await setFn({ data: { businessId, expose: next } });
      if (
        !alive.current ||
        attempt.current !== currentAttempt ||
        !hasCurrentPrivateRead(qc, key, state)
      )
        return;
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: auditKey });
      if (next && res.status === "pending") {
        toast.success("Request submitted — an admin will review shortly.");
      } else if (next && res.status === "approved") {
        toast.success("Sharing is live on the network.");
      } else {
        toast.success("Network sharing turned off.");
      }
    } catch {
      if (
        alive.current &&
        attempt.current === currentAttempt &&
        hasCurrentPrivateRead(qc, key, state)
      )
        toast.error("Could not update network sharing.");
    } finally {
      if (attempt.current === currentAttempt) {
        attempt.current = null;
        if (alive.current) setBusy(false);
      }
    }
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" /> Share stock with the 365 network
            </p>
            {ready && (
              <Badge variant={STATUS_VARIANT[status]} className="gap-1">
                {STATUS_ICON[status]} {STATUS_LABEL[status]}
              </Badge>
            )}
            {liveOnNetwork && (
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-600">
                Live
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Turning this on submits a request for admin review. Once approved, your live in-stock
            items, quantities, and price appear at <span className="font-mono">/parts/network</span>{" "}
            and customers can send requests in one click. Cost, location, and internal notes are
            never exposed. Admins can revoke access at any time.
          </p>
          {status === "revoked" && state?.review_note && (
            <p className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 p-2 text-sm text-destructive">
              <ShieldAlert className="inline h-3.5 w-3.5 mr-1" />
              Admin note: {state.review_note}
            </p>
          )}
          {status === "pending" && (
            <p className="mt-2 text-xs text-muted-foreground">
              Requested {state?.requested_at ? new Date(state.requested_at).toLocaleString() : ""}
            </p>
          )}
        </div>
        {ready && (
          <Switch
            checked={expose}
            onCheckedChange={(next) => void onToggle(next)}
            disabled={busy}
            aria-label="Toggle network stock sharing"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing || exposure.isFetching || exposure.isPending || busy}
          onClick={() => void refresh()}
        >
          Refresh network sharing
        </Button>
        {!ready &&
          (exposure.isError && !exposure.isFetching && !refreshing ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load network sharing.
            </p>
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              Loading network sharing…
            </p>
          ))}
      </div>

      <div className="border-t pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!ready}
          onClick={() => setShowAudit((v) => !v)}
          className="h-7 px-2"
        >
          <History className="h-3.5 w-3.5 mr-1" />
          {showAudit ? "Hide audit history" : "View audit history"}
        </Button>
        {showAudit && ready && (
          <PrivateExposureAudit accountId={accountId} businessId={businessId} />
        )}
      </div>
    </Card>
  );
}

function PrivateExposureAudit({
  accountId,
  businessId,
}: {
  accountId: string;
  businessId: string;
}) {
  const qc = useQueryClient();
  const auditFn = useServerFn(listNetworkExposureAudit);
  const alive = usePrivateScopeAlive();
  const [refreshing, setRefreshing] = useState(false);
  const key = ["business-exposure-audit", businessId, accountId];
  const audit = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => auditFn({ data: { businessId }, signal }),
    ...privateReadOptions,
  });
  const ready = usePrivateReadReady(qc, key, audit) && !refreshing;
  const rows = ready ? audit.data : undefined;
  async function refresh() {
    if (!alive.current) return;
    setRefreshing(true);
    try {
      await audit.refetch({ cancelRefetch: false });
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }
  return (
    <div className="mt-2 space-y-2 text-sm">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={refreshing || audit.isFetching || audit.isPending}
        onClick={() => void refresh()}
      >
        Refresh audit history
      </Button>
      {!ready &&
        (audit.isError && !audit.isFetching && !refreshing ? (
          <p role="alert" className="text-destructive">
            Could not load network sharing history.
          </p>
        ) : (
          <p role="status" className="text-muted-foreground">
            Loading audit history…
          </p>
        ))}
      {rows?.length === 0 && <p className="text-muted-foreground">No activity yet.</p>}
      {rows?.map((row) => (
        <div key={row.id} className="flex items-start justify-between gap-3 border-l-2 pl-3 py-1">
          <div className="min-w-0">
            <p className="font-medium">{ACTION_LABEL[row.action] ?? row.action}</p>
            {row.note && <p className="text-muted-foreground text-xs">{row.note}</p>}
            <p className="text-muted-foreground text-xs">
              {row.previous_status ?? "—"} → {row.new_status ?? "—"}
            </p>
          </div>
          <p className="text-xs text-muted-foreground whitespace-nowrap">
            {new Date(row.created_at).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}
