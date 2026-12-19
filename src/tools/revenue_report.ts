import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "revenue_report",
  access: "read",
  toolset: "analytics",
  op: "GET /events/revenue",
  description:
    "Gross, refunded and net revenue per currency in [from, to); subject (any identifier) " +
    "gives one person's lifetime value.",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      propertyId: S.property,
      subject: S.str,
    },
    ["from", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/revenue?${orgQuery(orgOf(a, c), {
        from: str(a, "from"),
        to: str(a, "to"),
        propertyId: opt(a, "propertyId"),
        subject: opt(a, "subject"),
      })}`,
    ),
};
