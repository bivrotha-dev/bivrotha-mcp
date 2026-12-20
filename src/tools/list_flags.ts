import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "list_flags",
  access: "read",
  toolset: "analytics",
  op: "GET /flags",
  description:
    "List feature flags of a property with their targeting, rollout guardrails (metric, direction, limit, minimum sample) and the last guardrail readout.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) => mgmt(c, `/flags?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
};
