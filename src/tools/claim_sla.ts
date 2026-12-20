import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (docs/legal/sla.md). */
export const tool: Tool = {
  name: "claim_sla",
  access: "sensitive",
  toolset: "billing",
  op: "POST /billing/sla/claims",
  preview: (a) =>
    `Claim the SLA credit for ${String(a.period)}: a negative line on the org's next open invoice.`,
  description:
    "Claim the SLA credit for a closed month (POST /billing/sla/claims), within 30 days after it " +
    "ends. The credit becomes a negative line of the next open invoice. Check get_sla first: " +
    "409 sla_no_credit_due when every covered SLO met its target, sla_already_claimed, " +
    "sla_claim_window_closed, sla_period_open, sla_not_effective or sla_contract_pricing; 403 " +
    "sla_not_eligible on the free plan. Needs org.manage and confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      period: { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$", description: "YYYY-MM" },
      confirm: S.confirm,
    },
    ["period"],
  ),
  run: (a, c) =>
    mgmt(c, `/billing/sla/claims?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json({ period: str(a, "period") }),
    }),
};
