import { useRef } from "react";
import { usePrivateScopeAlive } from "@/hooks/use-private-read";

// Client lifetime/single-flight guard only, not server authority or write rollback.
export function useOperationsActionScope(isCurrent: () => boolean) {
  const alive = usePrivateScopeAlive();
  const writing = useRef(false);
  const canAct = () => alive.current && isCurrent();
  return {
    canAct,
    begin() {
      if (!canAct() || writing.current) return false;
      writing.current = true;
      return true;
    },
    finish() {
      writing.current = false;
    },
  };
}
