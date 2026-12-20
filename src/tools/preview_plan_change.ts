import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const PLANS = ["free", "growth", "network", "business", "enterprise"];

/** Group: orientation. */
export const tool: Tool = {
  name: "preview_plan_change",
  // A dry run (POST /billing?dryRun=1): the payment provider is not called and nothing is stored.
  access: "read",
  toolset: "billing",
  op: "POST /billing",
  description:
    "What moving the org to another plan would do, with nothing changed (POST /billing?dryRun=1): " +
    "`gated` lists the features it would lose with the stored resources under each and whether they were " +
    "used in the last 30 days, `blocked` the meters that would stop at current usage, `overCaps` the " +
    "property and schema caps it would exceed, `cost` the price and month-end forecast, and `allowed` " +
    "whether the change itself would be accepted (else `refusal`). To make the change, the owner uses " +
    "the Billing page or POST /billing.",
  inputSchema: obj({ orgId: S.org, plan: { type: "string", enum: PLANS } }, ["plan"]),
  run: (a, c) =>
    mgmt(c, `/billing?${orgQuery(orgOf(a, c), { dryRun: "1" })}`, post({ plan: str(a, "plan") })),
};
