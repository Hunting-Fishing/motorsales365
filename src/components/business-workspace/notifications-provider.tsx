import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getWorkspaceNotifications } from "@/lib/workspace-notifications.functions";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";

type Counts = { tow: number; inquiries: number; bookings: number; messages: number; total: number };
type NotificationLease = { ownerId: string | null; dirty: boolean; draining: boolean };

type Ctx = {
  businessId: string;
  counts: Counts;
  data:
    | {
        tow: any[];
        inquiries: any[];
        bookings: any[];
        messages: any[];
        ownerId: string | null;
      }
    | undefined;
  isLoading: boolean;
  isReady: boolean;
  isError: boolean;
  status: "inactive" | "loading" | "error" | "refresh" | "ready";
  isCurrent: () => boolean;
  refetch: () => void;
  requestBrowserPermission: () => void;
  browserPermission: NotificationPermission | "unsupported";
};

const WorkspaceNotificationsCtx = createContext<Ctx | null>(null);
const EMPTY_COUNTS: Counts = { tow: 0, inquiries: 0, bookings: 0, messages: 0, total: 0 };

function browserPermissionNow(): NotificationPermission | "unsupported" {
  return typeof window === "undefined" ||
    typeof Notification === "undefined" ||
    !("Notification" in window)
    ? "unsupported"
    : Notification.permission;
}

function isNotificationData(value: unknown): value is NonNullable<Ctx["data"]> {
  if (!value || typeof value !== "object") return false;
  const data = value as NonNullable<Ctx["data"]>;
  return (
    (data.ownerId === null ||
      (typeof data.ownerId === "string" && data.ownerId.trim().length > 0)) &&
    [data.tow, data.inquiries, data.bookings, data.messages].every(
      (rows) =>
        Array.isArray(rows) &&
        rows.every((row) => row && typeof row.id === "string" && row.id.trim().length > 0),
    )
  );
}

export function useWorkspaceNotifications() {
  const v = useContext(WorkspaceNotificationsCtx);
  if (!v) throw new Error("useWorkspaceNotifications must be used inside provider");
  return v;
}

export function WorkspaceNotificationsProvider({
  businessId,
  children,
}: {
  businessId: string;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading || !user?.id || !businessId.trim()) {
    return (
      <WorkspaceNotificationsCtx.Provider
        value={{
          businessId,
          counts: EMPTY_COUNTS,
          data: undefined,
          isLoading: loading,
          isReady: false,
          isError: false,
          status: loading ? "loading" : "inactive",
          isCurrent: () => false,
          refetch: () => {},
          requestBrowserPermission: () => {},
          browserPermission: browserPermissionNow(),
        }}
      >
        {children}
      </WorkspaceNotificationsCtx.Provider>
    );
  }
  return (
    <ScopedNotifications
      key={JSON.stringify([user.id, businessId])}
      accountId={user.id}
      businessId={businessId}
    >
      {children}
    </ScopedNotifications>
  );
}

function ScopedNotifications({
  accountId,
  businessId,
  children,
}: {
  accountId: string;
  businessId: string;
  children: React.ReactNode;
}) {
  const load = useServerFn(getWorkspaceNotifications);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const alive = usePrivateScopeAlive();
  const queryKey = useMemo(
    () => ["workspace-notifications", accountId, businessId] as const,
    [accountId, businessId],
  );
  const q = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const data = await load({ data: { businessId }, signal });
      if (!isNotificationData(data)) throw new Error("Notification read failed");
      return data;
    },
    ...privateReadOptions,
    refetchOnWindowFocus: true,
  });
  const ready = usePrivateReadReady(qc, queryKey, q);
  const data = ready ? q.data : undefined;
  const isCurrent = useCallback(
    () => alive.current && ready && hasCurrentPrivateRead(qc, queryKey, data),
    [alive, ready, qc, queryKey, data],
  );
  const retryState = qc.getQueryState(queryKey);

  const [browserPermission, setBrowserPermission] = useState(browserPermissionNow);
  const permissionInFlight = useRef(false);
  const ownedToasts = useRef(new Set<string | number>());
  const ownedNotifications = useRef(new Set<Notification>());
  const dismissOwned = useCallback(() => {
    for (const id of ownedToasts.current) {
      try {
        toast.dismiss(id);
      } catch {
        // Continue retiring other resources if the toast host already closed.
      }
    }
    ownedToasts.current.clear();
    for (const notification of ownedNotifications.current) {
      notification.onclick = null;
      try {
        notification.close();
      } catch {
        // A browser notification may already be closed by its platform host.
      }
    }
    ownedNotifications.current.clear();
  }, []);

  // A lease survives an ordinary same-owner refresh, but a committed owner
  // change/error retires it permanently, including owner A-B-A transitions.
  const ownerLease = useRef<NotificationLease | undefined>(undefined);
  const [realtimeLease, setRealtimeLease] = useState<NotificationLease>();
  const [refreshHint, setRefreshHint] = useState<{ lease: NotificationLease }>();
  const currentRead = useRef<
    { data: NonNullable<Ctx["data"]>; lease: NotificationLease } | undefined
  >(undefined);
  const seenRef = useRef<Set<string>>(new Set());
  useLayoutEffect(() => {
    if (!data) {
      currentRead.current = undefined;
      if (q.isError) {
        if (ownerLease.current) ownerLease.current.dirty = false;
        ownerLease.current = undefined;
        setRealtimeLease(undefined);
        setRefreshHint(undefined);
        dismissOwned();
      }
      return;
    }
    if (!ownerLease.current || ownerLease.current.ownerId !== data.ownerId) {
      if (ownerLease.current) ownerLease.current.dirty = false;
      dismissOwned();
      ownerLease.current = { ownerId: data.ownerId, dirty: false, draining: false };
      setRealtimeLease(ownerLease.current);
      setRefreshHint(undefined);
      seenRef.current = new Set();
    }
    currentRead.current = { data, lease: ownerLease.current };
    setBrowserPermission(browserPermissionNow());
    [...data.tow, ...data.inquiries, ...data.bookings, ...data.messages].forEach((row) =>
      seenRef.current.add(row.id),
    );
  }, [data, q.isError, dismissOwned]);
  useLayoutEffect(
    () => () => {
      currentRead.current = undefined;
      if (ownerLease.current) ownerLease.current.dirty = false;
      ownerLease.current = undefined;
      dismissOwned();
    },
    [dismissOwned],
  );

  // Pending events carry only a lease-scoped dirty bit, never payloads or IDs.
  // Claim it before dispatch so an event during this read can request one later
  // read. The exact fetch state and per-lease latch prevent cancellation/bursts.
  useEffect(() => {
    const lease = refreshHint?.lease;
    if (!lease || !lease.dirty || lease.draining || !alive.current || ownerLease.current !== lease)
      return;
    const state = qc.getQueryState(queryKey);
    if (
      state?.status !== "success" ||
      state.fetchStatus !== "idle" ||
      !isNotificationData(state.data) ||
      state.data.ownerId !== lease.ownerId
    )
      return;
    const read = currentRead.current;
    if (
      !state.isInvalidated &&
      (read?.lease !== lease || !hasCurrentPrivateRead(qc, queryKey, read.data))
    )
      return;
    lease.dirty = false;
    lease.draining = true;
    setRefreshHint(undefined);
    const finish = () => {
      lease.draining = false;
      if (
        lease.dirty &&
        alive.current &&
        ownerLease.current === lease &&
        qc.getQueryState(queryKey)?.status === "success"
      )
        setRefreshHint({ lease });
    };
    void qc
      .invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false })
      .then(finish, finish);
  }, [refreshHint, data, q.fetchStatus, alive, qc, queryKey]);

  const requestBrowserPermission = async () => {
    const permissionLease = ownerLease.current;
    if (
      !isCurrent() ||
      !permissionLease ||
      permissionInFlight.current ||
      browserPermissionNow() !== "default"
    )
      return;
    permissionInFlight.current = true;
    try {
      const permission = await Notification.requestPermission();
      if (isCurrent()) setBrowserPermission(permission);
    } catch {
      if (isCurrent()) {
        const id = toast.error("Browser notification permission could not be requested.");
        ownedToasts.current.add(id);
        if (!isCurrent()) {
          ownedToasts.current.delete(id);
          toast.dismiss(id);
        }
      }
    } finally {
      permissionInFlight.current = false;
      // Ignore a stale promise result, but a fresh same-owner read may display
      // the browser's current global permission without requesting it again.
      const read = currentRead.current;
      if (
        !isCurrent() &&
        alive.current &&
        ownerLease.current === permissionLease &&
        read?.lease === permissionLease &&
        hasCurrentPrivateRead(qc, queryKey, read.data)
      ) {
        setBrowserPermission(browserPermissionNow());
      }
    }
  };

  const counts: Counts = useMemo(() => {
    const tow = data?.tow.length ?? 0;
    const inquiries = data?.inquiries.length ?? 0;
    const bookings = data?.bookings.length ?? 0;
    const messages = data?.messages.length ?? 0;
    return { tow, inquiries, bookings, messages, total: tow + inquiries + bookings + messages };
  }, [data]);

  // Realtime subscriptions
  useEffect(() => {
    if (!realtimeLease) return;
    let active = true;
    const lease = realtimeLease;
    const ownerId = lease.ownerId;
    const currentScope = () => active && alive.current && ownerLease.current === lease;
    const currentAction = () => {
      const read = currentRead.current;
      return (
        alive.current &&
        ownerLease.current === lease &&
        read?.lease === lease &&
        hasCurrentPrivateRead(qc, queryKey, read.data)
      );
    };
    const currentEvent = () => currentScope() && currentAction();
    const acceptRow = (row: any) => {
      if (
        !currentEvent() ||
        !row ||
        typeof row.id !== "string" ||
        !row.id.trim() ||
        seenRef.current.has(row.id)
      )
        return false;
      seenRef.current.add(row.id);
      return true;
    };
    const readEvent = (payload: any) => {
      if (!currentScope()) return;
      if (!currentEvent()) {
        const state = qc.getQueryState(queryKey);
        if (
          state?.status === "success" &&
          isNotificationData(state.data) &&
          state.data.ownerId === lease.ownerId &&
          !lease.dirty
        ) {
          lease.dirty = true;
          setRefreshHint({ lease });
        }
        return;
      }
      const row = payload?.new;
      return acceptRow(row) ? row : undefined;
    };

    const showToast = (
      kind: "tow" | "inquiry" | "booking" | "message",
      title: string,
      description: string,
      onClick: () => void,
    ) => {
      if (!currentEvent()) return;
      const view = () => {
        if (currentAction()) onClick();
      };
      // Play chime
      try {
        const audio = new Audio(
          "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ==",
        );
        if (!currentEvent()) return;
        audio.volume = 0.4;
        audio.play().catch(() => {});
      } catch {
        // Audio support is optional and must not prevent the visible alert.
      }
      if (!currentEvent()) return;

      const variant = kind === "tow" ? "error" : kind === "message" ? "info" : "success";
      const toastHandle: { id?: string | number } = {};
      const forgetToast = () => {
        if (toastHandle.id !== undefined) ownedToasts.current.delete(toastHandle.id);
      };
      const opts = {
        description,
        duration: 12_000,
        action: { label: "View", onClick: view },
        onDismiss: forgetToast,
        onAutoClose: forgetToast,
      };
      const id =
        variant === "error"
          ? toast.error(title, opts)
          : variant === "info"
            ? toast.info(title, opts)
            : toast.success(title, opts);
      toastHandle.id = id;
      ownedToasts.current.add(id);
      if (!currentEvent()) {
        ownedToasts.current.delete(id);
        toast.dismiss(id);
        return;
      }

      // Browser notification when tab hidden
      if (
        typeof document !== "undefined" &&
        document.hidden &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        browserPermissionNow() === "granted"
      ) {
        try {
          const n = new Notification(title, { body: description, tag: kind });
          ownedNotifications.current.add(n);
          if (!currentEvent()) {
            ownedNotifications.current.delete(n);
            n.close();
            return;
          }
          n.onclick = () => {
            if (!currentAction()) return;
            window.focus();
            view();
          };
          n.onclose = () => ownedNotifications.current.delete(n);
        } catch {
          // Browser support or permission may change before construction.
        }
      }
    };

    const channel = supabase.channel(`workspace-notif-${accountId}-${businessId}`);

    // Tow requests
    if (ownerId) {
      channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tow_requests",
          filter: `provider_id=eq.${ownerId}`,
        },
        (payload: any) => {
          const row = readEvent(payload);
          if (!row) return;
          showToast(
            "tow",
            "New tow request",
            `${row.vehicle_summary ?? "Vehicle"} • ${row.pickup_city ?? "Pickup"}`,
            () =>
              navigate({
                to: "/dashboard/business/$businessId/dispatch",
                params: { businessId },
              }),
          );
          if (currentEvent())
            void qc.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false });
        },
      );
      // Also catch when an open request is targeted to us via requested_provider_id
      channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tow_requests",
          filter: `requested_provider_id=eq.${ownerId}`,
        },
        (payload: any) => {
          const row = readEvent(payload);
          if (!row) return;
          showToast(
            "tow",
            "Tow request offered to you",
            `${row.vehicle_summary ?? "Vehicle"} • ${row.pickup_city ?? "Pickup"}`,
            () =>
              navigate({ to: "/dashboard/business/$businessId/dispatch", params: { businessId } }),
          );
          if (currentEvent())
            void qc.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false });
        },
      );

      channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${ownerId}`,
        },
        (payload: any) => {
          const row = readEvent(payload);
          if (!row) return;
          showToast("message", "New message", (row.body ?? "").slice(0, 120), () =>
            navigate({ to: "/dashboard/inbox" as any }),
          );
          if (currentEvent())
            void qc.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false });
        },
      );
    }

    channel.on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "business_inquiries",
        filter: `business_id=eq.${businessId}`,
      },
      (payload: any) => {
        const row = readEvent(payload);
        if (!row) return;
        showToast(
          "inquiry",
          `New inquiry from ${row.name ?? "customer"}`,
          (row.message ?? "").slice(0, 120),
          () => navigate({ to: `/dashboard/business/${businessId}` as any }),
        );
        if (currentEvent())
          void qc.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false });
      },
    );

    channel.on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "business_bookings",
        filter: `business_id=eq.${businessId}`,
      },
      (payload: any) => {
        const row = readEvent(payload);
        if (!row) return;
        showToast(
          "booking",
          `New booking from ${row.customer_name ?? "customer"}`,
          `Starts ${new Date(row.starts_at).toLocaleString()}`,
          () => navigate({ to: `/dashboard/business/${businessId}` as any }),
        );
        if (currentEvent())
          void qc.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false });
      },
    );

    channel.subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [accountId, businessId, realtimeLease, alive, navigate, qc, queryKey]);

  const value: Ctx = {
    businessId,
    counts,
    data,
    isLoading: q.isFetching,
    isReady: !!data,
    isError: q.isError,
    status: data ? "ready" : q.isFetching ? "loading" : q.isError ? "error" : "refresh",
    isCurrent,
    refetch: () => {
      if (
        alive.current &&
        qc.getQueryState(queryKey) === retryState &&
        retryState?.fetchStatus !== "fetching"
      )
        void q.refetch();
    },
    requestBrowserPermission,
    browserPermission,
  };

  return (
    <WorkspaceNotificationsCtx.Provider value={value}>
      {children}
    </WorkspaceNotificationsCtx.Provider>
  );
}
