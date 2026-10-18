import { useId, useMemo, useRef, useSyncExternalStore } from "react";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateScopeAlive,
} from "./use-private-read";

type AppointmentResource = "list" | "customers" | "vehicles";

// A client read lifetime, not native session, membership or transaction authority.
export function useAppointmentPrivateRead<T>({
  accountId,
  resource,
  scope,
  enabled = true,
  fetch,
  validate,
}: {
  accountId: string;
  resource: AppointmentResource;
  scope: string;
  enabled?: boolean;
  fetch: (signal: AbortSignal) => Promise<T>;
  validate: (value: unknown) => value is T;
}) {
  const qc = useQueryClient();
  const readerId = useId();
  const alive = usePrivateScopeAlive();
  const key = useMemo(
    () => ["shop-manager", "appointments", accountId, resource, scope, readerId],
    [accountId, resource, scope, readerId],
  );
  const query = useQuery({
    ...privateReadOptions,
    queryKey: key,
    enabled,
    queryFn: async ({ signal }) => {
      const rows = await fetch(signal);
      if (signal.aborted || !validate(rows))
        throw new Error("Appointment data could not be loaded.");
      return { accountId, resource, scope, rows };
    },
  });
  const queryHash = hashKey(key);
  const snapshot = useSyncExternalStore(
    (notify) =>
      qc.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) notify();
      }),
    () => qc.getQueryState(key),
    () => undefined,
  );
  const counter = useRef(0);
  const epoch = useMemo(() => (snapshot ? ++counter.current : 0), [snapshot]);
  const value = query.data;
  let rows: T | undefined;
  let valid = false;
  try {
    if (value !== null && typeof value === "object") {
      const fields = ["accountId", "resource", "scope", "rows"].map((name) =>
        Object.getOwnPropertyDescriptor(value, name),
      );
      if (
        fields.every((field) => field && "value" in field) &&
        fields[0]!.value === accountId &&
        fields[1]!.value === resource &&
        fields[2]!.value === scope &&
        validate(fields[3]!.value)
      ) {
        rows = fields[3]!.value as T;
        valid = true;
      }
    }
  } catch {
    // A malformed cache value is not a healthy empty private response.
  }
  const isFrameCurrent = () => alive.current && enabled && qc.getQueryState(key) === snapshot;
  const isCurrent = () =>
    isFrameCurrent() && query.isFetchedAfterMount && valid && hasCurrentPrivateRead(qc, key, value);
  const refresh = () => {
    if (isFrameCurrent() && snapshot?.fetchStatus === "idle")
      void query.refetch({ cancelRefetch: false });
  };
  return {
    data: valid ? rows : undefined,
    ready: isCurrent(),
    failed: enabled && (query.isError || (query.isSuccess && !valid)),
    epoch,
    isCurrent,
    isFrameCurrent,
    refresh,
    refreshing: enabled && snapshot?.fetchStatus !== "idle",
  };
}
