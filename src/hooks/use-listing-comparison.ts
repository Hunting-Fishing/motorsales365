import { useSyncExternalStore } from "react";

const KEY = "365_listing_comparison_v1";
const EMPTY: readonly string[] = Object.freeze([]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let ids = EMPTY;
let initialized = false;
const listeners = new Set<() => void>();

function parse(value: string | null): readonly string[] {
  try {
    const values: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(values) || values.length > 4) return EMPTY;
    if (!values.every((v): v is string => typeof v === "string" && UUID.test(v))) return EMPTY;
    const normalized = values.map((v) => v.toLowerCase());
    return new Set(normalized).size === normalized.length ? Object.freeze(normalized) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function initialize() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    ids = parse(window.localStorage.getItem(KEY));
  } catch {
    // Storage may be blocked. The current tab still supports an in-memory tray.
  }
}

function snapshot() {
  initialize();
  return ids;
}

function publish(next: readonly string[], persist: boolean) {
  if (ids.length === next.length && ids.every((id, i) => id === next[i])) return;
  ids = Object.freeze([...next]);
  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      // Do not reload stale persisted values over the usable in-memory selection.
    }
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  initialize();
  listeners.add(listener);
  const storage = (event: StorageEvent) => {
    try {
      if (event.storageArea !== window.localStorage || (event.key !== KEY && event.key !== null))
        return;
      publish(event.key === null ? EMPTY : parse(event.newValue), false);
    } catch {
      // A blocked storage accessor must not break the current comparison.
    }
  };
  window.addEventListener("storage", storage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", storage);
  };
}

export function toggleComparisonId(id: string): "added" | "removed" | "full" | "invalid" {
  initialize();
  if (!UUID.test(id)) return "invalid";
  const value = id.toLowerCase();
  if (ids.includes(value)) {
    publish(
      ids.filter((entry) => entry !== value),
      true,
    );
    return "removed";
  }
  if (ids.length === 4) return "full";
  publish([...ids, value], true);
  return "added";
}

export function clearComparison() {
  initialize();
  publish(EMPTY, true);
}

/** Only public listing IDs are retained, never listing rows, prices or seller data. */
export function useListingComparison() {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
