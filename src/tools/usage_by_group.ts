import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "usage_by_group",
  access: "read",
  toolset: "billing",
  op: "GET /usage",
  description:
    "What each group of the data (a store, a team) caused between two days (GET /usage?groupBy=group): " +
    "events, lookups and audience evaluations (segmentEvals, shown and never billed) per group, the " +
    "busiest first, with each group's share of the organisation's events. from and to are UTC days " +
    "(default: this month so far); limit is 1 to 1000 (default 100). Rows are kept 400 days. A group " +
    "may use at most 20% of the organisation's edge rate by default (a 429 with scope group).",
  inputSchema: obj({
    orgId: S.org,
    from: { type: "string", format: "date", description: "First day, YYYY-MM-DD (UTC)" },
    to: { type: "string", format: "date", description: "Last day, YYYY-MM-DD (UTC), inclusive" },
    limit: {
      type: "integer",
      minimum: 1,
      maximum: 1000,
      description: "Groups returned (default 100)",
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/usage?${orgQuery(orgOf(a, c), {
        groupBy: "group",
        from: opt(a, "from"),
        to: opt(a, "to"),
        limit: typeof a.limit === "number" ? String(a.limit) : opt(a, "limit"),
      })}`,
    ),
};
