import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-51). */
export const tool: Tool = {
  name: "revenue_streams",
  access: "read",
  toolset: "analytics",
  op: "GET /events/revenue/streams",
  description:
    "Every revenue stream (revenue, gmv, fees, tax, shipping, payout, refund, platform_revenue, " +
    "credit) with the money fields that feed it: the fields your schemas tag with x-bv-revenue, " +
    "the standard events' own, and the default revenue attribute. Pass a stream name to " +
    "revenue_report to total it; streams are never added together.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) =>
    mgmt(
      c,
      `/events/revenue/streams?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`,
    ),
};
