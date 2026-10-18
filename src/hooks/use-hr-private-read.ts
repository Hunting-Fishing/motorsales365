import { useId, useMemo, useRef, useSyncExternalStore } from "react";
import { hashKey, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  hasCurrentPrivateRead,
  privateReadOptions,
  usePrivateScopeAlive,
} from "./use-private-read";
import { useShopRealtime } from "./use-shop-realtime";

// Client scope only: no membership, fresh native session or transaction authority.
export function useHrPrivateRead<T>({
  accountId,
  resource,
  tables,
  fetch,
  validate,
}: {
  accountId: string;
  resource: string;
  tables: string[];
  fetch: (signal: AbortSignal) => Promise<T>;
  validate: (value: unknown) => value is T;
}) {
  const qc = useQueryClient();
  const readerId = useId();
  const alive = usePrivateScopeAlive();
  const key = useMemo(
    () => ["shop-manager", resource, accountId, readerId],
    [resource, accountId, readerId],
  );
  const query = useQuery({
    ...privateReadOptions,
    queryKey: key,
    queryFn: async ({ signal }) => {
      const value = await fetch(signal);
      if (signal.aborted || !validate(value)) throw new Error("HR data could not be loaded.");
      return { accountId, value };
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
  const scope = useMemo(
    () => ({
      id: `hr:${resource}:${accountId}:${readerId}`,
      invalidate: () => {
        if (alive.current)
          void qc.invalidateQueries({ queryKey: key, exact: true }, { cancelRefetch: false });
      },
    }),
    [resource, accountId, readerId, alive, qc, key],
  );
  useShopRealtime(tables, scope);
  const value = query.data;
  const valid =
    value !== null &&
    typeof value === "object" &&
    Object.prototype.hasOwnProperty.call(value, "accountId") &&
    Object.prototype.hasOwnProperty.call(value, "value") &&
    value.accountId === accountId &&
    validate(value.value);
  const isCurrent = () =>
    alive.current &&
    query.isFetchedAfterMount &&
    valid &&
    qc.getQueryState(key) === snapshot &&
    hasCurrentPrivateRead(qc, key, value);
  const refresh = () => {
    if (alive.current && qc.getQueryState(key) === snapshot && snapshot?.fetchStatus === "idle")
      void query.refetch({ cancelRefetch: false });
  };
  return {
    data: valid ? value?.value : undefined,
    ready: isCurrent(),
    failed: query.isError || (query.isSuccess && !valid),
    epoch,
    isCurrent,
    invalidate: scope.invalidate,
    refresh,
    refreshing: snapshot?.fetchStatus !== "idle",
  };
}
