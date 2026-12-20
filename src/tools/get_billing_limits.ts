import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: billing (OP-38). */
export const tool: Tool = {
  name: "get_billing_limits",
  access: "read",
  toolset: "billing",
  op: "GET /billing/limits",
  description:
    "The org's monthly spend cap on overage (USD), what it does when reached (alert, block_reads or " +
    "non_personal), its monthly lookup budgets per property or key with this month's use, and this " +
    "month's overage so far (GET /billing/limits). A cap of 0 never bills past the plan. An org that " +
    "pays through another org shows that payer's limits in billedBy.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/limits?${orgQuery(orgOf(a, c))}`),
};
