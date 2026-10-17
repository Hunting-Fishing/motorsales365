import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { hashKey, type QueryClient, type UseQueryResult } from "@tanstack/react-query";

// Client privacy only. These witnesses do not replace server authorization or
// cancel a write that has already reached its server function.
export const privateReadOptions = {
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: "always" as const,
  placeholderData: undefined,
  retry: false,
  structuralSharing: false,
};

export function usePrivateScopeAlive() {
  const alive = useRef(false);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

export function usePrivateReadReady(
  client: QueryClient,
  key: readonly unknown[],
  query: Pick<UseQueryResult, "isSuccess" | "isFetchedAfterMount" | "isFetching">,
) {
  const queryHash = hashKey(key);
  const invalidated = useSyncExternalStore(
    (notify) =>
      client.getQueryCache().subscribe((event) => {
        if (event.query.queryHash === queryHash) notify();
      }),
    () => client.getQueryCache().get(queryHash)?.state.isInvalidated ?? false,
    () => false,
  );
  return query.isSuccess && query.isFetchedAfterMount && !query.isFetching && !invalidated;
}

export function hasCurrentPrivateRead(client: QueryClient, key: readonly unknown[], data: unknown) {
  const state = client.getQueryState(key);
  return (
    state?.status === "success" &&
    state.fetchStatus === "idle" &&
    !state.isInvalidated &&
    state.data === data
  );
}
