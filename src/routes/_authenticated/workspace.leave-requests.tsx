import { createFileRoute } from "@tanstack/react-router";
import { hashKey, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CalendarDays, Check, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShopRealtime } from "@/hooks/use-shop-realtime";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import { smSupabase, supabase } from "@/lib/shop-manager/db";

export const Route = createFileRoute("/_authenticated/workspace/leave-requests")({
  head: () => ({
    meta: [{ title: "Leave Requests — Shop Manager" }, { name: "robots", content: "noindex" }],
  }),
  component: LeaveRequestsPage,
  errorComponent: ({ error, reset }) => (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold">Leave Requests</h1>
        <p className="mt-2 text-destructive">{String((error as any)?.message ?? error)}</p>
        <Button className="mt-4" onClick={reset}>
          Retry
        </Button>
      </div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="p-10">Not found</div>
    </SiteLayout>
  ),
});

type Req = {
  id: string;
  employee_id: string;
  leave_type_id: string | null;
  start_date: string;
  end_date: string;
  hours: number;
  reason: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  created_at: string;
};

async function fetchAll(accountId: string, signal: AbortSignal) {
  const [requests, leaveTypes, leaveBalances, user] = await Promise.all([
    (smSupabase as any)
      .from("leave_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .abortSignal(signal),
    (smSupabase as any)
      .from("leave_types")
      .select("id,name,color")
      .eq("is_active", true)
      .abortSignal(signal),
    (smSupabase as any)
      .from("employee_leave_balances")
      .select("id,employee_id,leave_type_id,used_hours,balance_hours,accrued_hours")
      .abortSignal(signal),
    supabase.auth.getUser(),
  ]);
  if (
    signal.aborted ||
    requests.error ||
    leaveTypes.error ||
    leaveBalances.error ||
    user.error ||
    !Array.isArray(requests.data) ||
    !Array.isArray(leaveTypes.data) ||
    !Array.isArray(leaveBalances.data) ||
    user.data?.user?.id !== accountId
  )
    throw new Error("Leave requests could not be loaded.");
  const reqs = requests.data,
    types = leaveTypes.data,
    bals = leaveBalances.data,
    userRes = user.data;
  // Determine if current user can approve (manager/admin/owner in shop_manager.profiles or public.user_roles)
  const uid = userRes?.user?.id ?? null;
  let canApprove = false;
  if (uid) {
    const { data: prof, error } = await (smSupabase as any)
      .from("profiles")
      .select("role")
      .eq("id", uid)
      .maybeSingle()
      .abortSignal(signal);
    if (error || signal.aborted) throw new Error("Leave requests could not be loaded.");
    const role = String(prof?.role ?? "").toLowerCase();
    if (["owner", "admin", "manager"].includes(role)) canApprove = true;
    if (!canApprove) {
      const { data: pubRole, error } = await supabase
        .rpc("has_role", { _user_id: uid, _role: "admin" })
        .abortSignal(signal);
      if (error || signal.aborted) throw new Error("Leave requests could not be loaded.");
      if (pubRole === true) canApprove = true;
    }
  }
  return {
    reqs: (reqs ?? []) as Req[],
    types: (types ?? []) as { id: string; name: string; color: string | null }[],
    balances: (bals ?? []) as {
      id: string;
      employee_id: string;
      leave_type_id: string;
      used_hours: number;
      balance_hours: number;
      accrued_hours: number;
    }[],
    currentUserId: uid,
    canApprove,
  };
}

function isLeaveRead(
  data: unknown,
  accountId: string,
): data is Awaited<ReturnType<typeof fetchAll>> {
  if (!data || typeof data !== "object") return false;
  const value = data as Awaited<ReturnType<typeof fetchAll>>;
  return (
    value.currentUserId === accountId &&
    typeof value.canApprove === "boolean" &&
    Array.isArray(value.reqs) &&
    value.reqs.every(
      (row) =>
        row &&
        typeof row.id === "string" &&
        row.id.trim() &&
        typeof row.employee_id === "string" &&
        typeof row.status === "string" &&
        typeof row.start_date === "string" &&
        typeof row.end_date === "string" &&
        (row.reason === null || typeof row.reason === "string") &&
        (row.review_notes === null || typeof row.review_notes === "string"),
    ) &&
    Array.isArray(value.types) &&
    value.types.every((row) => row && typeof row.id === "string" && typeof row.name === "string") &&
    Array.isArray(value.balances)
  );
}

function statusBadge(s: string) {
  if (s === "approved")
    return (
      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Approved</Badge>
    );
  if (s === "rejected")
    return <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300">Rejected</Badge>;
  if (s === "cancelled") return <Badge variant="outline">Cancelled</Badge>;
  return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">Pending</Badge>;
}

function LeaveRequestsPage() {
  return (
    <SiteLayout>
      <LeaveRequestsContent />
    </SiteLayout>
  );
}

export function LeaveRequestsContent() {
  const { user, loading } = useAuth();
  const accountId = typeof user?.id === "string" ? user.id : "";
  if (loading) return <p role="status">Loading leave requests…</p>;
  if (!accountId.trim()) return <p role="status">Sign in to use leave requests.</p>;
  return <LeaveRequestsReader key={accountId} accountId={accountId} />;
}

function LeaveRequestsReader({ accountId }: { accountId: string }) {
  const qc = useQueryClient();
  const readerId = useId();
  const alive = usePrivateScopeAlive();
  const key = useMemo(
    () => ["shop-manager", "leave_requests", accountId, readerId],
    [accountId, readerId],
  );
  const query = useQuery({
    ...privateReadOptions,
    queryKey: key,
    queryFn: ({ signal }) => fetchAll(accountId, signal),
  });
  const queryHash = hashKey(key);
  const snapshot = useSyncExternalStore(
    (notify) =>
      qc.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) notify();
      }),
    () => qc.getQueryState<Awaited<ReturnType<typeof fetchAll>>>(key),
    () => undefined,
  );
  const epochRef = useRef(0);
  const epoch = useMemo(() => ++epochRef.current, [snapshot]);
  const scope = useMemo(
    () => ({
      id: `${accountId}:${readerId}`,
      invalidate: () => {
        if (alive.current)
          void qc.invalidateQueries({ queryKey: key, exact: true }, { cancelRefetch: false });
      },
    }),
    [accountId, readerId, alive, qc, key],
  );
  useShopRealtime(["leave_requests", "leave_types", "employee_leave_balances"], scope);
  const current = () =>
    alive.current &&
    isLeaveRead(query.data, accountId) &&
    qc.getQueryState(key) === snapshot &&
    hasCurrentPrivateRead(qc, key, query.data);
  const refresh = () => {
    if (alive.current && qc.getQueryState(key) === snapshot && snapshot?.fetchStatus === "idle")
      void query.refetch({ cancelRefetch: false });
  };
  if (query.isError || (query.isSuccess && !isLeaveRead(query.data, accountId)))
    return (
      <div role="alert">
        Leave requests could not be loaded.{" "}
        <Button disabled={snapshot?.fetchStatus !== "idle"} onClick={refresh}>
          Retry leave requests
        </Button>
      </div>
    );
  if (!query.isFetchedAfterMount || !current() || !query.data)
    return (
      <div role="status">
        Loading leave requests…{" "}
        <Button disabled={snapshot?.fetchStatus !== "idle"} onClick={refresh}>
          Refresh leave requests
        </Button>
      </div>
    );
  return (
    <LeaveRequestsForm
      key={epoch}
      accountId={accountId}
      data={query.data}
      isCurrent={current}
      invalidate={scope.invalidate}
    />
  );
}

function LeaveRequestsForm({
  accountId,
  data,
  isCurrent,
  invalidate,
}: {
  accountId: string;
  data: Awaited<ReturnType<typeof fetchAll>>;
  isCurrent: () => boolean;
  invalidate: () => void;
}) {
  const alive = usePrivateScopeAlive();
  const busy = useRef(false);
  const uncertainRef = useRef(false);
  const current = () => alive.current && isCurrent();
  const [uncertain, setUncertain] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    leave_type_id: "",
    start_date: "",
    end_date: "",
    hours: "8",
    reason: "",
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!current()) throw new Error("Retired leave request");
      const { data: u, error: authError } = await supabase.auth.getUser();
      if (!current() || authError || u.user?.id !== accountId)
        throw new Error("Retired leave request");
      const { error } = await (smSupabase as any).from("leave_requests").insert({
        employee_id: u.user.id,
        leave_type_id: form.leave_type_id || null,
        start_date: form.start_date,
        end_date: form.end_date,
        hours: Number(form.hours) || 0,
        reason: form.reason || null,
        status: "pending",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (!current()) return;
      toast.success("Leave request submitted");
      if (!current()) return;
      setOpen(false);
      setForm({ leave_type_id: "", start_date: "", end_date: "", hours: "8", reason: "" });
      invalidate();
    },
    onError: () => {
      if (current()) {
        uncertainRef.current = true;
        setUncertain(true);
      }
    },
    onSettled: () => {
      busy.current = false;
    },
  });

  const review = useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: "approved" | "rejected";
      notes?: string;
    }) => {
      if (!current()) throw new Error("Retired leave review");
      if (!data?.canApprove) throw new Error("You do not have permission to review leave requests");
      const row = data.reqs.find((r) => r.id === id);
      if (!row || row.status !== "pending") throw new Error("Request is no longer pending");
      if (row && row.employee_id === data.currentUserId)
        throw new Error("You cannot review your own request");
      const { data: u, error: authError } = await supabase.auth.getUser();
      if (!current() || authError || u.user?.id !== accountId)
        throw new Error("Retired leave review");
      const { error } = await (smSupabase as any)
        .from("leave_requests")
        .update({
          status,
          reviewed_by: u.user?.id ?? null,
          reviewed_at: new Date().toISOString(),
          review_notes: notes ?? null,
        })
        .eq("id", id);
      if (error) throw error;
      if (!current()) throw new Error("Retired leave review");

      // On approve, deduct from used_hours in balance
      if (status === "approved" && row && row.leave_type_id) {
        const { data: bal } = await (smSupabase as any)
          .from("employee_leave_balances")
          .select("id,used_hours,balance_hours")
          .eq("employee_id", row.employee_id)
          .eq("leave_type_id", row.leave_type_id)
          .maybeSingle();
        if (!current()) throw new Error("Retired leave review");
        if (bal) {
          await (smSupabase as any)
            .from("employee_leave_balances")
            .update({
              used_hours: Number(bal.used_hours || 0) + Number(row.hours),
              balance_hours: Number(bal.balance_hours || 0) - Number(row.hours),
            })
            .eq("id", bal.id);
        }
      }
    },
    onSuccess: (_d, v) => {
      if (!current()) return;
      toast.success(v.status === "approved" ? "Approved" : "Rejected");
      if (!current()) return;
      invalidate();
    },
    onError: () => {
      if (current()) {
        uncertainRef.current = true;
        setUncertain(true);
      }
    },
    onSettled: () => {
      busy.current = false;
    },
  });

  const guarded = (action: () => void) => {
    if (current() && !busy.current) action();
  };
  const dispatch = (action: () => void) =>
    guarded(() => {
      if (uncertainRef.current) return;
      busy.current = true;
      action();
    });

  const reqs = data?.reqs ?? [];
  const pending = reqs.filter((r) => r.status === "pending");
  const decided = reqs.filter((r) => r.status !== "pending");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="h-6 w-6" /> Leave Requests
          </h1>
          <p className="text-sm text-muted-foreground">
            Submit time-off requests and manage approvals.
          </p>
        </div>
        <Dialog open={open} onOpenChange={(value) => guarded(() => setOpen(value))}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" /> New Request
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Time Off</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Leave Type</Label>
                <Select
                  value={form.leave_type_id}
                  onValueChange={(v) => guarded(() => setForm((f) => ({ ...f, leave_type_id: v })))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {data?.types.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Start</Label>
                  <Input
                    type="date"
                    value={form.start_date}
                    onChange={(e) =>
                      guarded(() => setForm((f) => ({ ...f, start_date: e.target.value })))
                    }
                  />
                </div>
                <div>
                  <Label>End</Label>
                  <Input
                    type="date"
                    value={form.end_date}
                    onChange={(e) =>
                      guarded(() => setForm((f) => ({ ...f, end_date: e.target.value })))
                    }
                  />
                </div>
              </div>
              <div>
                <Label>Hours</Label>
                <Input
                  type="number"
                  value={form.hours}
                  onChange={(e) => guarded(() => setForm((f) => ({ ...f, hours: e.target.value })))}
                />
              </div>
              <div>
                <Label>Reason (optional)</Label>
                <Textarea
                  value={form.reason}
                  onChange={(e) =>
                    guarded(() => setForm((f) => ({ ...f, reason: e.target.value })))
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => guarded(() => setOpen(false))}>
                Cancel
              </Button>
              <Button
                onClick={() => dispatch(() => submit.mutate())}
                disabled={
                  submit.isPending ||
                  review.isPending ||
                  uncertain ||
                  !form.start_date ||
                  !form.end_date
                }
              >
                {submit.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {uncertain && (
        <p role="alert">
          The leave change could not be confirmed and may be partial. Check request history and
          reconcile balances before another attempt.{" "}
          <Button onClick={() => guarded(invalidate)}>Refresh leave requests</Button>
        </p>
      )}
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="history">History ({decided.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="space-y-3 pt-4">
          {pending.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No pending requests.
              </CardContent>
            </Card>
          )}
          {pending.map((r) => (
            <RequestRow
              key={r.id}
              r={r}
              types={data?.types ?? []}
              isCurrent={current}
              busy={submit.isPending || review.isPending || uncertain}
              onReview={(status, notes) =>
                dispatch(() => review.mutate({ id: r.id, status, notes }))
              }
              reviewable={!!data?.canApprove && r.employee_id !== data?.currentUserId}
            />
          ))}
        </TabsContent>
        <TabsContent value="history" className="space-y-3 pt-4">
          {decided.map((r) => (
            <RequestRow
              key={r.id}
              r={r}
              types={data?.types ?? []}
              isCurrent={current}
              onReview={() => {}}
            />
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RequestRow({
  r,
  types,
  onReview,
  reviewable,
  isCurrent,
  busy,
}: {
  r: Req;
  types: { id: string; name: string; color: string | null }[];
  onReview: (status: "approved" | "rejected", notes?: string) => void;
  reviewable?: boolean;
  isCurrent: () => boolean;
  busy?: boolean;
}) {
  const [notes, setNotes] = useState("");
  const type = types.find((t) => t.id === r.leave_type_id);
  return (
    <Card>
      <CardHeader className="pb-3 flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            {type?.name ?? "Leave"} {statusBadge(r.status)}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {r.start_date} → {r.end_date} · {r.hours}h · submitted{" "}
            {new Date(r.created_at).toLocaleDateString()}
          </p>
        </div>
      </CardHeader>
      {(r.reason || r.review_notes || reviewable) && (
        <CardContent className="pt-0 space-y-3">
          {r.reason && <p className="text-sm">{r.reason}</p>}
          {r.review_notes && (
            <p className="text-sm text-muted-foreground italic">Reviewer: {r.review_notes}</p>
          )}
          {reviewable && (
            <div className="flex gap-2 pt-2 border-t">
              <Input
                placeholder="Review notes (optional)"
                value={notes}
                onChange={(e) => {
                  if (isCurrent() && !busy) setNotes(e.target.value);
                }}
                className="flex-1"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (isCurrent()) onReview("rejected", notes || undefined);
                }}
              >
                <X className="h-4 w-4 mr-1" /> Reject
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (isCurrent()) onReview("approved", notes || undefined);
                }}
              >
                <Check className="h-4 w-4 mr-1" /> Approve
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
