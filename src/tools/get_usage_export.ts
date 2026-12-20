import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: billing (OP-104). */
export const tool: Tool = {
  name: "get_usage_export",
  access: "read",
  toolset: "billing",
  op: "GET /billing/usage-export",
  description:
    "The usage and cost of an invoice split for rebilling (GET /billing/usage-export): one row per " +
    "group and meter with quantity, included and billable quantity, unit price and amountUsd; the " +
    "amounts add up to the invoice total and what no group used is the row `unallocated`. It changes " +
    "nothing. Needs data.read. 404 no_invoice for a month without an invoice.",
  inputSchema: obj({
    orgId: S.org,
    period: { type: "string", description: "YYYY-MM; default the last closed month" },
    groupBy: {
      type: "string",
      description: "property (default), propertyGroup, org or label:<key>",
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/billing/usage-export?${orgQuery(orgOf(a, c), {
        period: opt(a, "period"),
        groupBy: opt(a, "groupBy"),
        format: "json",
      })}`,
    ),
};
