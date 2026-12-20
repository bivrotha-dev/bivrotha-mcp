import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "market_ledger",
  access: "read",
  toolset: "config",
  op: "GET /market/ledger",
  description:
    "Preview. The provider's payout ledger: one row per sale and per settled usage with chargeCents, feeCents and payoutCents (fee + payout = charge), settledAt and invoiceRef once a closed month is on an invoice. period (YYYY-MM) limits it to a month.",
  inputSchema: obj(
    { orgId: S.org, period: { type: "string", pattern: "^[0-9]{4}-[0-9]{2}$" } },
    [],
  ),
  run: (a, c) => mgmt(c, `/market/ledger?${orgQuery(orgOf(a, c), { period: opt(a, "period") })}`),
};
