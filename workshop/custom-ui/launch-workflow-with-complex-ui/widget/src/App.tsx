import { useMemo, useState } from "react";
import "./App.css";
import { startRun, type ApiContext } from "./api";
import { CHANGES, SERVICES } from "./config";
import { DEV_MOCK, usePostMessageData } from "./hooks/usePostMessageData";
import { useRunPolling } from "./hooks/useRunPolling";
import { TenantGrid } from "./components/TenantGrid";
import { RunPanel } from "./components/RunPanel";

export function App() {
  const { portToken, portApiBaseUrl, user } = usePostMessageData();

  // All hooks run on every render, before any early return (Port delivers the token late).
  const [service, setService] = useState(SERVICES[0]);
  const [changeId, setChangeId] = useState(CHANGES[0].id);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);

  const ctx: ApiContext | null = useMemo(
    () =>
      portToken && portApiBaseUrl
        ? { baseUrl: portApiBaseUrl, token: portToken, mock: DEV_MOCK }
        : null,
    [portToken, portApiBaseUrl]
  );
  const { run, error: pollError } = useRunPolling(ctx, runId);

  const change = CHANGES.find((c) => c.id === changeId) ?? CHANGES[0];
  const disabledRegions = change.unsupportedRegions ?? [];

  // Portal links: origin of the embedding page, never the API base URL.
  const portOrigin = useMemo(() => {
    try {
      return document.referrer ? new URL(document.referrer).origin : "https://app.port.io";
    } catch {
      return "https://app.port.io";
    }
  }, []);

  if (!ctx) {
    return (
      <div className="shell shell--message">
        <p className="muted">Waiting for Port context…</p>
      </div>
    );
  }

  const onChangeType = (id: string) => {
    setChangeId(id);
    // Drop any selected tenants the new change can't target.
    const blocked = CHANGES.find((c) => c.id === id)?.unsupportedRegions ?? [];
    setSelected((prev) => new Set([...prev].filter((k) => !blocked.some((r) => k.endsWith(`-${r}`)))));
  };

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const id = await startRun(ctx, {
        service,
        change: changeId,
        targets: [...selected].sort(),
        notes,
      });
      setRunId(id);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setRunId(null);
    setSelected(new Set());
    setNotes("");
  };

  if (runId) {
    return (
      <div className="shell">
        <RunPanel runId={runId} run={run} error={pollError} portOrigin={portOrigin} onReset={reset} />
      </div>
    );
  }

  const canSubmit = selected.size > 0 && !submitting;

  return (
    <div className="shell">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) submit();
        }}
      >
        <div className="row">
          <label className="field">
            <span>Service</span>
            <select value={service} onChange={(e) => setService(e.target.value)}>
              {SERVICES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Change</span>
            <select value={changeId} onChange={(e) => onChangeType(e.target.value)}>
              {CHANGES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="field">
          <span>
            Target tenants <em className="muted">(environment × region)</em>
          </span>
          <TenantGrid selected={selected} disabledRegions={disabledRegions} onChange={setSelected} />
          {disabledRegions.length > 0 && (
            <p className="hint">
              {disabledRegions.join(", ")} not supported for “{change.label}”, so it is disabled.
            </p>
          )}
        </div>

        <label className="field">
          <span>Notes</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
          />
        </label>

        {submitError && <p className="error">Couldn't start the run: {submitError}</p>}

        <div className="actions">
          <span className="muted">
            {selected.size} tenant{selected.size === 1 ? "" : "s"} selected
            {user?.email ? ` · running as ${user.email}` : ""}
          </span>
          <button type="submit" className="btn" disabled={!canSubmit}>
            {submitting ? "Starting…" : "Start workflow"}
          </button>
        </div>
      </form>
    </div>
  );
}
