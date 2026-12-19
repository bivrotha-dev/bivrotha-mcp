import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics. */
export const tool: Tool = {
  name: "mrr_report",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/mrr",
  description:
    "Monthly recurring revenue of the live subscriptions per product, plan or kind, one row per currency (nothing is converted). A person or a group can hold several subscriptions; a trialing, paused, unpaid or cancelled one is not counted (GET /analytics/mrr).",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    by: { type: "string", enum: ["product", "plan_id", "kind"], default: "product" },
    at: { type: "string", description: "RFC 3339 time or YYYY-MM-DD; default now" },
    unit: {
      type: "string",
      enum: ["person", "group"],
      description: "Only subscriptions held by people or by groups; default both",
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/analytics/mrr?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        by: opt(a, "by"),
        at: opt(a, "at"),
        unit: opt(a, "unit"),
      })}`,
    ),
};
