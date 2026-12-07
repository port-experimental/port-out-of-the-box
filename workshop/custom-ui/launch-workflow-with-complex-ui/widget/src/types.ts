export type ChangeType = {
  id: string;
  label: string;
  /** Regions where this change cannot be applied (shown disabled in the grid). */
  unsupportedRegions?: string[];
};

export type NodeRun = {
  identifier: string;
  status: string;
  result?: string | null;
  node: { identifier: string };
};

export type WorkflowRun = {
  identifier: string;
  status: "COMPLETED" | "IN_PROGRESS" | "CANCELLING" | "WAITING_FOR_INPUT";
  result?: "SUCCESS" | "FAILED" | "CANCELLED" | null;
  summary?: string;
  nodeRuns: NodeRun[];
};

export type LaunchInputs = {
  service: string;
  change: string;
  targets: string[];
  notes: string;
};
