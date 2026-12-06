import { TRIGGER_NODE, WORKFLOW_ID } from "./config";
import type { LaunchInputs, WorkflowRun } from "./types";

export type ApiContext = {
  baseUrl: string;
  token: string;
  /** Local dev only: simulate Port instead of calling it. */
  mock: boolean;
};

async function call<T>(ctx: ApiContext, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${ctx.baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${ctx.token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Keep the full response in the console; show a short message in the UI.
    console.error("Port API error", res.status, body);
    throw new Error(body?.message || body?.error || `Request failed (${res.status})`);
  }
  return body as T;
}

// ---- mock (npm run dev outside Port) ---------------------------------------
const mockRuns = new Map<string, { startedAt: number; inputs: LaunchInputs }>();

function mockRun(id: string): WorkflowRun {
  const entry = mockRuns.get(id)!;
  const elapsed = Date.now() - entry.startedAt;
  const done = elapsed > 4000;
  return {
    identifier: id,
    status: done ? "COMPLETED" : "IN_PROGRESS",
    result: done ? "SUCCESS" : null,
    summary: done ? `Mock run for ${entry.inputs.targets.length} tenant(s).` : undefined,
    nodeRuns: [
      { identifier: "n1", status: "COMPLETED", result: "SUCCESS", node: { identifier: "trigger" } },
      {
        identifier: "n2",
        status: done ? "COMPLETED" : "IN_PROGRESS",
        result: done ? "SUCCESS" : null,
        node: { identifier: "summarise" },
      },
    ],
  };
}

// ---- public API ------------------------------------------------------------
export async function startRun(ctx: ApiContext, inputs: LaunchInputs): Promise<string> {
  if (ctx.mock) {
    const id = `wfr_mock${Math.random().toString(36).slice(2, 10)}`;
    mockRuns.set(id, { startedAt: Date.now(), inputs });
    return id;
  }
  const data = await call<{ workflowRun: { identifier: string } }>(
    ctx,
    `/v1/workflows/${encodeURIComponent(WORKFLOW_ID)}/runs?trigger_node=${encodeURIComponent(TRIGGER_NODE)}`,
    { method: "POST", body: JSON.stringify({ inputs }) }
  );
  return data.workflowRun.identifier;
}

export async function getRun(ctx: ApiContext, runId: string): Promise<WorkflowRun> {
  if (ctx.mock) return mockRun(runId);
  const data = await call<{ workflowRun: WorkflowRun }>(
    ctx,
    `/v1/workflows/runs/${encodeURIComponent(runId)}`
  );
  return data.workflowRun;
}
