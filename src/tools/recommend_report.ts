import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (docs/recommendations.md, section 8): the performance report. */
export const tool: Tool = {
  name: "recommend_report",
  access: "read",
  toolset: "audiences",
  op: "GET /recommend/report",
  description:
    "How recommendations perform: shown, viewed, clicked, converted, revenue, click-through, conversion rate and revenue per shown item per slot, strategy and variant, each experiment arm with its lift against the baseline (ctr, conversionRate, revenuePerShown, each with a 95% interval). `groupBy` cuts the lines by up to 3 of day, catalog, owner, category, fallback, personalized, device, position (owner and category within 31 days). `answers` says how each slot's answers were served (share served as a fallback, and why). Events need only recId and itemId: the rest comes from the server's answer log. A purchase of an item the person clicked is counted without a recommendation_converted event (convertedClickThrough; convertedViewThrough and viewThroughRevenue are view-through, reported apart); `goals` gives each goal event of the slot its own rate, and the lift (lift.metric) is computed on the slot's primaryGoal.",
  inputSchema: obj({
    orgId: S.org,
    slot: { ...S.str, description: "Only this slot" },
    from: { ...S.str, description: "ISO 8601 start (default: 30 days before `to`)" },
    to: { ...S.str, description: "ISO 8601 end, exclusive (default: now)" },
    groupBy: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "day",
          "catalog",
          "owner",
          "category",
          "fallback",
          "personalized",
          "device",
          "position",
        ],
      },
      maxItems: 3,
    },
  }),
  run: (a, c) => {
    const groupBy = Array.isArray(a.groupBy) ? a.groupBy.map(String).join(",") : undefined;
    return mgmt(
      c,
      `/recommend/report?${orgQuery(orgOf(a, c), {
        slot: opt(a, "slot"),
        from: opt(a, "from"),
        to: opt(a, "to"),
        groupBy,
      })}`,
    );
  },
};
