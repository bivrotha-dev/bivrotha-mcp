import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "market_statements",
  access: "read",
  toolset: "config",
  op: "GET /market/statements",
  description:
    "Preview. The provider's payout statement: totals per month (sales, usage, charge, fee, payout).",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/market/statements?${orgQuery(orgOf(a, c))}`),
};
