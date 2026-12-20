import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (docs/legal/sla.md). */
export const tool: Tool = {
  name: "get_sla",
  access: "read",
  toolset: "billing",
  op: "GET /billing/sla",
  description:
    "The org's SLA month (GET /billing/sla): attainment per covered SLO measured by the external " +
    "prober (lookup, flags and destinations availability, delivery delay), the credit tier it " +
    "earns (0, 10, 25 or 50 percent of the monthly fee), what that is worth, whether the SLA was " +
    "in effect, the last day a claim is accepted (claimBy) and the claim's status. " +
    "period is YYYY-MM, default this month.",
  inputSchema: obj({
    orgId: S.org,
    period: { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$", description: "YYYY-MM" },
  }),
  run: (a, c) => mgmt(c, `/billing/sla?${orgQuery(orgOf(a, c), { period: opt(a, "period") })}`),
};
