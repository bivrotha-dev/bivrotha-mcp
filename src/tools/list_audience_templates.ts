import { enc, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audience_templates",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/templates",
  description:
    "The 11 audience templates (new_not_activated, activated, power_users, slipping_away, reached_plan_limit, payment_failed, cancelled_within_30_days, abandoned_cart, saved_not_bought, repeat_buyers, one_time_buyers) with their parameters, an example definition, the sentence for it, how it refreshes and the org's own event names to choose from (the 20 sent in the last 30 days that are spelled most like the default). vertical keeps one group: saas, ecommerce or any. The answer is {templates: [...]}.",
  inputSchema: obj({
    orgId: S.org,
    vertical: { type: "string", enum: ["saas", "ecommerce", "any"] },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/templates?${orgQuery(orgOf(a, c))}${typeof a.vertical === "string" ? `&vertical=${enc(a.vertical)}` : ""}`,
    ),
};
