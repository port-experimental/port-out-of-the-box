import { useEffect, useState } from "react";
import { getRun, type ApiContext } from "../api";
import type { WorkflowRun } from "../types";

const POLL_MS = 2000;

/** Polls a run until it is COMPLETED. Safe to call with a null runId. */
export function useRunPolling(ctx: ApiContext | null, runId: string | null) {
  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRun(null);
    setError(null);
    if (!ctx || !runId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      try {
        const next = await getRun(ctx, runId);
        if (cancelled) return;
        setRun(next);
        if (next.status !== "COMPLETED") timer = setTimeout(tick, POLL_MS);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      }
    };
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // ctx is rebuilt each render; depend on its primitives instead.
  }, [ctx?.baseUrl, ctx?.token, ctx?.mock, runId]); // eslint-disable-line react-hooks/exhaustive-deps

  return { run, error };
}
