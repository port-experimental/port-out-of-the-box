import type { WorkflowRun } from "../types";

type Props = {
  runId: string;
  run: WorkflowRun | null;
  error: string | null;
  portOrigin: string;
  onReset: () => void;
};

function badge(status: string, result?: string | null) {
  if (status === "COMPLETED") return result === "SUCCESS" ? "ok" : "fail";
  if (status === "WAITING_FOR_INPUT") return "wait";
  return "run";
}

export function RunPanel({ runId, run, error, portOrigin, onReset }: Props) {
  const overall = run ? badge(run.status, run.result) : "run";
  return (
    <section className="panel" aria-live="polite">
      <header className="panel__head">
        <h2>Run {runId}</h2>
        <span className={`badge badge--${overall}`}>
          {run ? (run.status === "COMPLETED" ? run.result ?? "DONE" : run.status) : "STARTING"}
        </span>
      </header>

      {error && <p className="error">Couldn't read run status: {error}</p>}

      <ol className="steps">
        {(run?.nodeRuns ?? []).map((n) => (
          <li key={n.identifier}>
            <span className={`dot dot--${badge(n.status, n.result)}`} />
            <span className="steps__name">{n.node.identifier}</span>
            <span className="muted">
              {n.status === "COMPLETED" ? n.result ?? "" : n.status.toLowerCase().replace(/_/g, " ")}
            </span>
          </li>
        ))}
        {!run && !error && <li className="muted">Waiting for first status…</li>}
      </ol>

      {run?.summary && <pre className="summary">{run.summary}</pre>}

      <div className="actions">
        <a
          className="link"
          href={`${portOrigin}/workflows/runs/${encodeURIComponent(runId)}`}
          target="_blank"
          rel="noreferrer"
        >
          Open in Port ↗
        </a>
        <button type="button" className="btn btn--secondary" onClick={onReset}>
          New request
        </button>
      </div>
    </section>
  );
}
