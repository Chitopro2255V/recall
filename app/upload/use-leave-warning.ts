import { useEffect } from "react";

/** Asks before closing or reloading the tab while there's work to lose. */
export function useLeaveWarning() {
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
}
