import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "billing_entitlements",
  access: "read",
  toolset: "billing",
  op: "GET /billing/entitlements",
  description:
    "Every plan feature with whether the org's plan includes it, the routes it gates, whether it was " +
    "used in the last 30 days and how many stored resources depend on it (GET /billing/entitlements). " +
    "Use it before suggesting a plan change; preview_plan_change says what a given change would take away.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/entitlements?${orgQuery(orgOf(a, c))}`),
};
