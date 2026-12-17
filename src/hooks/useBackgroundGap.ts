import { useCallback, useEffect, useRef, useState } from "react";

const MIN_GAP_MS = 30_000;

export function useBackgroundGap(active: boolean, onReturn?: () => void) {
  const [gapSeconds, setGapSeconds] = useState<number | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const onReturnRef = useRef(onReturn);
  onReturnRef.current = onReturn;

  useEffect(() => {
    if (!active) {
      hiddenAtRef.current = null;
      return;
    }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      onReturnRef.current?.();
      if (hiddenAt !== null && Date.now() - hiddenAt >= MIN_GAP_MS) {
        setGapSeconds(Math.round((Date.now() - hiddenAt) / 1000));
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active]);

  const clearGap = useCallback(() => setGapSeconds(null), []);

  return { gapSeconds, clearGap };
}
