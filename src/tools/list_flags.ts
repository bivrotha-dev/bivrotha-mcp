import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "list_flags",
  access: "read",
  toolset: "analytics",
  op: "GET /flags",
  description:
    "List feature flags and experiments of a property, with their targeting, rollout guardrails (metric, direction, limit, minimum sample) and the last guardrail readout. Every flag carries stale and staleReason (not changed for staleDays, default 30, and in that time evaluated by nobody or serving one variant); stale: true lists only those, a clean-up list.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      stale: { type: "boolean", description: "Only stale flags (true) or only the others (false)" },
      staleDays: { type: "integer", minimum: 1, maximum: 365 },
    },
    ["propertyId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/flags?${orgQuery(orgOf(a, c), {
        propertyId: str(a, "propertyId"),
        stale: typeof a.stale === "boolean" ? String(a.stale) : undefined,
        staleDays: a.staleDays === undefined ? undefined : String(a.staleDays),
      })}`,
    ),
};
