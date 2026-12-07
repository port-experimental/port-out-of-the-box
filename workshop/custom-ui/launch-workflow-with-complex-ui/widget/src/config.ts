import type { ChangeType } from "./types";

/** The workflow this widget starts, and the trigger node inside it. */
export const WORKFLOW_ID = "demo_multi_tenant_change";
export const TRIGGER_NODE = "trigger";

// Demo data. In a real build these would come from the catalog (service tenants).
export const ENVIRONMENTS = ["dev", "preprod", "uat", "prod"] as const;
export const REGIONS = ["EUS", "FRC", "JPE", "CAC"] as const;

export const CHANGES: ChangeType[] = [
  { id: "scale_out", label: "Scale out Container App" },
  { id: "update_image", label: "Update container image" },
  { id: "add_cosmos_db", label: "Add Cosmos DB", unsupportedRegions: ["JPE"] },
  { id: "grant_service_bus_access", label: "Grant Service Bus access" },
];

export const SERVICES = ["claims-scoring", "fraud-detector", "document-intake"];

export const tenantKey = (env: string, region: string) => `${env}-${region}`;
