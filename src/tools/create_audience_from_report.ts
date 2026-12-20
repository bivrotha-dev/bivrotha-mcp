import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (AJ-101). */
export const tool: Tool = {
  name: "create_audience_from_report",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/from-report",
  description:
    "Save the people in one cell of a report as an audience (POST /audiences/from-report). Name the report with kind funnel, retention, ltv, breakdown, paths or attribution and params (the report's query string as an object, as a saved report stores it), or kind query with query (the POST /analytics/query body), and the cell: funnel {reached} (the people whose furthest step is that one), retention {day, offset, retained}, ltv {day}, breakdown or query {group: {dimension: value}}, paths {path: [step names], group?}, attribution {channel, campaign}. mode snapshot (default) makes a static audience of the people in the cell now who granted purpose (default analytics): 422 below_k_min when fewer than kMin (default 50, at least 50) consenting people are in it, 422 too_many_subjects over 1,000,000; size is rounded. mode live (funnel only) saves the step as a rule that stays current. A report counted in groups (unit=group:<kind>) has no list of people. To look first, POST /analytics/subjects answers the rounded count and a sample.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      kind: { enum: ["funnel", "retention", "ltv", "breakdown", "paths", "attribution", "query"] },
      params: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "The report's query string as an object (every kind but query)",
      },
      query: { type: "object", description: "kind query: the POST /analytics/query body" },
      cell: { type: "object", description: "The cell of the report (see the description)" },
      purpose: {
        type: "string",
        description: "The purpose the people must have granted (default analytics)",
      },
      usage: { enum: ["first_party", "export", "advertising", "network"] },
      kMin: {
        type: "integer",
        minimum: 50,
        description: "Fewest consenting people the cell may hold (default 50)",
      },
      mode: {
        enum: ["snapshot", "live"],
        description: "snapshot (default) or live (a funnel step as a rule)",
      },
    },
    ["name", "kind", "cell"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences/from-report?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
