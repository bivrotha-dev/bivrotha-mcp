import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Args, Tool } from "./_types.ts";

const budgets = (a: Args): unknown[] | undefined =>
  Array.isArray(a.lookupBudgets) ? a.lookupBudgets : undefined;

/** Group: billing (OP-38). */
export const tool: Tool = {
  name: "set_billing_limits",
  access: "write",
  toolset: "billing",
  op: "PUT /billing/limits",
  idempotent: true,
  // a cap that refuses or blanks lookups changes what the org's site and apps get: the user confirms it
  sensitiveWhen: (a) =>
    a.onCap === "block_reads" || a.onCap === "non_personal" || budgets(a) !== undefined,
  preview: (a) =>
    `${
      a.monthlySpendCapUsd === null || a.monthlySpendCapUsd === undefined
        ? "remove the spend cap"
        : `cap overage at $${String(a.monthlySpendCapUsd)} a month`
    }; at the cap: ${String(a.onCap)}${
      budgets(a) ? `; replace the lookup budgets with ${budgets(a)?.length} budget(s)` : ""
    }`,
  description:
    "Set the monthly spend cap on overage in USD (null for none; 0 never bills past the plan), what happens at " +
    "100% of it (onCap: alert only tells; block_reads answers lookups 429 quota_exceeded with scope spend_cap; " +
    "non_personal answers them without a profile, personalized false) and, when lookupBudgets is given, replace " +
    "the monthly lookup budgets per property or key ([] clears them all; leave it out to keep them). A key or " +
    "property over its budget answers 429 with scope key_budget or property_budget; others still answer. " +
    "Events are never blocked by the cap. The edge enforces within about 90 seconds. Needs org.manage; " +
    "409 billed_by_linked_org for an org that pays through another (PUT /billing/limits).",
  inputSchema: obj(
    {
      orgId: S.org,
      monthlySpendCapUsd: {
        type: ["number", "null"],
        minimum: 0,
        description:
          "Most overage, in USD, a month may bill; null for no cap; 0 never bills past the plan",
      },
      onCap: { type: "string", enum: ["alert", "block_reads", "non_personal"] },
      lookupBudgets: {
        type: "array",
        maxItems: 500,
        items: obj(
          {
            scope: { type: "string", enum: ["property", "key"] },
            id: { type: "string", format: "uuid", description: "The property id or the key id" },
            monthlyLookupBudget: { type: "integer", minimum: 0 },
          },
          ["scope", "id", "monthlyLookupBudget"],
        ),
      },
    },
    ["monthlySpendCapUsd", "onCap"],
  ),
  run: (a, c) =>
    mgmt(c, `/billing/limits?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json({
        monthlySpendCapUsd: a.monthlySpendCapUsd === undefined ? null : a.monthlySpendCapUsd,
        onCap: a.onCap,
        ...(budgets(a) ? { lookupBudgets: budgets(a) } : {}),
      }),
    }),
};
