import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "billing_summary",
  access: "read",
  toolset: "billing",
  op: "GET /billing",
  description:
    "The org's plan, usage against its quota and the month-end forecast with its range (GET /billing). " +
    "`paymentStatus` is past_due with `graceUntil` for the 14 days after a failed payment, `interval` and " +
    "`addons` say how the plan is billed, and `trial` (endsAt, daysLeft) is the running 30-day trial or null.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing?${orgQuery(orgOf(a, c))}`),
};
