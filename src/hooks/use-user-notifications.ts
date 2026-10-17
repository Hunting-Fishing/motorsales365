import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { hashKey, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateReadReady,
  usePrivateScopeAlive,
} from "@/hooks/use-private-read";
import {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/user-notifications.functions";

const KEY = ["user-notifications"] as const;

type NotificationItem = {
  id: string;
  category: string;
  title: string;
  body: string | null;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
} & Record<string, unknown>;
type NotificationData = { items: NotificationItem[]; unreadCount: number };
type ReadScope = {
  key: string;
  epoch: number;
  alive: boolean;
  initialDataUpdates: number;
  writing: boolean;
};

function validNotifications(value: unknown): value is NotificationData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<NotificationData>;
  return (
    typeof data.unreadCount === "number" &&
    Number.isSafeInteger(data.unreadCount) &&
    data.unreadCount >= 0 &&
    Array.isArray(data.items) &&
    data.items.every(
      (item) =>
        item &&
        typeof item.id === "string" &&
        item.id.trim().length > 0 &&
        typeof item.category === "string" &&
        typeof item.title === "string" &&
        typeof item.created_at === "string" &&
        [item.body, item.link_url, item.read_at].every(
          (field) => field === null || typeof field === "string",
        ),
    )
  );
}

export function useUserNotifications(options?: {
  limit?: number;
  enabled?: boolean;
  category?: string;
}) {
  const { user, loading } = useAuth();
  const client = useQueryClient();
  const fetcher = useServerFn(listMyNotifications);
  const accountId = user?.id ?? null;
  const category = options?.category;
  const limit = options?.limit ?? 20;
  const requested = options?.enabled ?? true;
  const baseEnabled = !!accountId && accountId.trim().length > 0 && !loading && requested;
  const readerId = useId();
  const nextEpoch = useRef(0);
  const scopeKey = JSON.stringify([accountId, loading, requested, category ?? null, limit]);
  const [scope, setScope] = useState<ReadScope>();
  const epoch = scope?.alive && scope.key === scopeKey ? scope.epoch : null;
  const queryKey = useMemo(
    () => [...KEY, accountId, category ?? null, limit, readerId, epoch] as const,
    [accountId, category, limit, readerId, epoch],
  );
  const queryHash = hashKey(queryKey);
  useLayoutEffect(() => {
    const committedEpoch = ++nextEpoch.current;
    const committedKey = [...KEY, accountId, category ?? null, limit, readerId, committedEpoch];
    const next: ReadScope = {
      key: scopeKey,
      epoch: committedEpoch,
      alive: true,
      initialDataUpdates: client.getQueryState(committedKey)?.dataUpdateCount ?? 0,
      writing: false,
    };
    setScope(next);
    return () => {
      next.alive = false;
    };
  }, [scopeKey, client, accountId, category, limit, readerId]);
  const active = baseEnabled && !!scope?.alive && scope.key === scopeKey;
  const query = useQuery<NotificationData>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!scope?.alive || scope.key !== scopeKey || scope.epoch !== epoch)
        throw new Error("Notifications unavailable.");
      const result = await fetcher({
        data: { limit: options?.limit ?? 20, category: options?.category },
        signal,
      });
      if (!validNotifications(result)) throw new Error("Notifications unavailable.");
      return result;
    },
    enabled: active,
    ...privateReadOptions,
    refetchInterval: 60_000,
  });
  const fresh = usePrivateReadReady(client, queryKey, query);
  const readState = useSyncExternalStore(
    useCallback(
      (notify) =>
        client.getQueryCache().subscribe((event) => {
          if (event.query.queryHash === queryHash) notify();
        }),
      [client, queryHash],
    ),
    () => client.getQueryState<NotificationData>(queryKey),
    () => undefined,
  );
  const afterScope =
    active && !!scope && !!readState && readState.dataUpdateCount > scope.initialDataUpdates;
  const ready = afterScope && fresh && validNotifications(query.data);
  const isCurrent = () =>
    !!scope?.alive &&
    scope.key === scopeKey &&
    ready &&
    client.getQueryState(queryKey) === readState &&
    hasCurrentPrivateRead(client, queryKey, query.data);
  const canRefetch = () =>
    !!scope?.alive &&
    scope.key === scopeKey &&
    active &&
    client.getQueryState(queryKey) === readState &&
    readState?.fetchStatus === "idle";
  const refetch = async () => {
    if (!canRefetch()) return undefined;
    try {
      const result = await query.refetch({ cancelRefetch: false });
      const latest = client.getQueryState(queryKey);
      if (
        !scope?.alive ||
        scope.key !== scopeKey ||
        !latest ||
        latest.dataUpdateCount <= scope.initialDataUpdates ||
        !validNotifications(result.data) ||
        !hasCurrentPrivateRead(client, queryKey, result.data)
      )
        return undefined;
      return result.data;
    } catch {
      return undefined;
    }
  };
  const privateStatus: "inactive" | "loading" | "error" | "ready" = !baseEnabled
    ? "inactive"
    : !active
      ? "loading"
      : ready
        ? "ready"
        : query.isError || (afterScope && fresh && !validNotifications(query.data))
          ? "error"
          : "loading";
  return {
    data: ready ? query.data : undefined,
    privateStatus,
    isLoading: privateStatus === "loading",
    isFetching: active && query.isFetching,
    isError: privateStatus === "error",
    isSuccess: privateStatus === "ready",
    error: privateStatus === "error" ? new Error("Notifications unavailable.") : null,
    isCurrent,
    accountId,
    refetch,
    retry: () => {
      void refetch();
    },
    canRefetch: canRefetch(),
    guardNavigation: (event: MouseEvent<HTMLAnchorElement>) => {
      if (isCurrent()) return;
      event.preventDefault();
      event.stopPropagation();
    },
    isWriting: active && !!scope?.writing,
    beginWrite: () => {
      if (!isCurrent() || !scope || scope.writing) return false;
      scope.writing = true;
      return true;
    },
    finishWrite: () => {
      if (scope) scope.writing = false;
    },
  };
}

type CurrentRead = ReturnType<typeof useUserNotifications>;
type WriteTicket = {
  isCurrent: () => boolean;
  write: () => Promise<{ ok: boolean }>;
  accountId: string | null;
};

// Bound client callbacks only. No server authority, affected-row proof or write cancellation.
function useBoundNotificationMutation<T>(
  read: CurrentRead,
  allowed: (value: T) => boolean,
  writer: (value: T) => Promise<{ ok: boolean }>,
) {
  const client = useQueryClient();
  const alive = usePrivateScopeAlive();
  const mutation = useMutation({
    retry: false,
    mutationFn: async (ticket: WriteTicket) => {
      if (!ticket.isCurrent()) return undefined;
      const result = await ticket.write();
      if (!result || result.ok !== true) throw new Error("Could not confirm notification update.");
      return result;
    },
    onSuccess: async (result, ticket) => {
      if (result?.ok && ticket.isCurrent()) {
        await client.invalidateQueries({ queryKey: [...KEY, ticket.accountId] });
      }
    },
  });
  const mutateAsync = async (value: T) => {
    if (!alive.current || !read.isCurrent() || !allowed(value) || !read.beginWrite())
      return undefined;
    const ticket: WriteTicket = {
      isCurrent: () => alive.current && read.isCurrent(),
      write: () => writer(value),
      accountId: read.accountId,
    };
    try {
      const result = await mutation.mutateAsync(ticket);
      return ticket.isCurrent() ? result : undefined;
    } catch {
      return undefined;
    } finally {
      read.finishWrite();
    }
  };
  const current = mutation.variables?.isCurrent() ?? false;
  return {
    mutate: (value: T) => {
      void mutateAsync(value);
    },
    mutateAsync,
    isPending: current && mutation.isPending,
    isError: current && mutation.isError,
    error: current && mutation.isError ? new Error("Could not confirm notification update.") : null,
  };
}

export function useMarkNotificationRead(read: CurrentRead) {
  const mark = useServerFn(markNotificationRead);
  return useBoundNotificationMutation(
    read,
    (id: string) => !!read.data?.items.some((item) => item.id === id && item.read_at === null),
    (id: string) => mark({ data: { id } }),
  );
}

export function useMarkAllNotificationsRead(read: CurrentRead) {
  const markAll = useServerFn(markAllNotificationsRead);
  return useBoundNotificationMutation(
    read,
    (_value: void) => (read.data?.unreadCount ?? 0) > 0,
    (_value: void) => markAll(),
  );
}
