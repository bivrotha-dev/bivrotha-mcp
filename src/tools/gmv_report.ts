import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue, sales volume (MK-64, MK-74). */
export const tool: Tool = {
  name: "gmv_report",
  access: "read",
  toolset: "analytics",
  op: "GET /events/gmv",
  description:
    "Sales volume per currency in [from, to), apart from revenue: what sellers sold through the " +
    "platform (sale_made events and any money field tagged as the revenue stream gmv). Per currency: " +
    "sales, gross, fees, shipping, cost, refunded (refunds with a negative gmv, matched by order id) and " +
    "net. subject is one seller's identifier, groupId one group (a store), channel one sales channel; " +
    "groupBy channel answers {channels: [{channel, currencies}]}. It is never added to revenue: use " +
    "revenue_report for what the platform earns.",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      propertyId: S.property,
      subject: S.str,
      groupId: S.str,
      channel: { type: "string", description: "only this sales channel (a lower-case slug)" },
      groupBy: { type: "string", enum: ["channel"], description: "one report per sales channel" },
    },
    ["from", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/gmv?${orgQuery(orgOf(a, c), {
        from: str(a, "from"),
        to: str(a, "to"),
        propertyId: opt(a, "propertyId"),
        subject: opt(a, "subject"),
        groupId: opt(a, "groupId"),
        channel: opt(a, "channel"),
        groupBy: opt(a, "groupBy"),
      })}`,
    ),
};
