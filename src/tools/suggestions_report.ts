import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (MK-93): feedback on generated suggestions. */
export const tool: Tool = {
  name: "suggestions_report",
  access: "read",
  toolset: "audiences",
  op: "GET /suggestions/report",
  description:
    "How generated suggestions (a drafted listing, a price, a reply) perform (GET /suggestions/report): shown, accepted, edited, rejected and converted per feature, model and variant, with acceptanceRate, editRate, rejectRate, conversionRate, the average edit distance, the fields people edited, the reject reasons, revenue, and each experiment arm's acceptance lift against the baseline with a 95% interval. Built from suggestion_shown, suggestion_accepted, suggestion_edited, suggestion_rejected and suggestion_converted events; recommendation reports never include them.",
  inputSchema: obj({
    orgId: S.org,
    feature: { ...S.str, description: "Only this feature" },
    model: { ...S.str, description: "Only this model" },
    from: { ...S.str, description: "ISO 8601 start (default: 30 days before `to`)" },
    to: { ...S.str, description: "ISO 8601 end, exclusive (default: now)" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/suggestions/report?${orgQuery(orgOf(a, c), {
        feature: opt(a, "feature"),
        model: opt(a, "model"),
        from: opt(a, "from"),
        to: opt(a, "to"),
      })}`,
    ),
};
