import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (docs/recommendations.md, "Exposure and fairness"): who the impressions went to. */
export const tool: Tool = {
  name: "recommend_exposure_report",
  access: "read",
  toolset: "audiences",
  op: "GET /recommend/report/exposure",
  description:
    "How the impressions of a recommendation slot are spread over owners (sellers) or brands: per value shown, explored (impressions added by the slot's exploration positions), clicked, converted, revenue per currency, share of all impressions and click-through, by shown descending, one page at a time (`limit` up to 200, `cursor` from nextCursor). `total` and `concentration` cover every value of the period, not the page: gini (0 = equal counts, towards 1 = one value takes everything), hhi (sum of squared shares), top1PctShare and top10PctShare, and a Lorenz curve. Counts come from recommendation_shown, recommendation_clicked and recommendation_converted events, so they are right only when the integration sends recommendation_shown (the widgets do). Use it to decide a slot's `exposure` rule (maxShare, explore) or to check one.",
  inputSchema: obj({
    orgId: S.org,
    slot: { ...S.str, description: "Only this slot (default: every slot)" },
    field: {
      type: "string",
      enum: ["owner", "brand"],
      description: "Count by owner (default) or brand",
    },
    from: { ...S.str, description: "ISO 8601 start (default: 30 days before `to`)" },
    to: { ...S.str, description: "ISO 8601 end (default: now)" },
    limit: {
      type: "integer",
      minimum: 1,
      maximum: 200,
      description: "Values per page (default 50)",
    },
    cursor: { ...S.str, description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/recommend/report/exposure?${orgQuery(orgOf(a, c), {
        slot: opt(a, "slot"),
        field: opt(a, "field"),
        from: opt(a, "from"),
        to: opt(a, "to"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
