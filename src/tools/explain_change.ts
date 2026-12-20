import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-109). */
export const tool: Tool = {
  name: "explain_change",
  access: "read",
  toolset: "analytics",
  op: "POST /analytics/explain",
  description:
    "Why did a number change (POST /analytics/explain): reads a report's figure for two periods and splits the change by the values of each dimension. Give reportId (a saved report) or definition (a report definition such as {kind: series, params: {event: signup_completed}}), from and to (YYYY-MM-DD, an ISO date-time, -7d or today); compareFrom and compareTo default to the equally long period just before. Answers change and changePct, contributors (dim, value, current, previous, delta, share of the change; biggest first), combined (the top two dimensions crossed, such as one campaign on one device type), unexplained and notes. Plain arithmetic over the stored events, no model. Works for a series, a breakdown or events query measuring count, uniques or a sum, and a funnel (its last step, an estimate); uniques shares are marked approximate. dimensions (up to 8, e.g. country, device, utm_campaign, attr.plan) default to the built-in ones and the event's most filled attributes; top (1-20, default 5) is how many values are listed.",
  inputSchema: obj(
    {
      orgId: S.org,
      reportId: { ...S.uuid, description: "A saved report" },
      definition: {
        type: "object",
        description:
          "A report definition to explain without saving it: {kind, params} or {kind: query, query}",
      },
      from: {
        type: "string",
        description: "Start of the period: YYYY-MM-DD, an ISO date-time, -7d or today",
      },
      to: { type: "string", description: "End of the period" },
      compareFrom: {
        type: "string",
        description: "Start of the compared period (default: the same length before from)",
      },
      compareTo: { type: "string" },
      dimensions: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 8 },
      top: { type: "integer", minimum: 1, maximum: 20, default: 5 },
    },
    ["from", "to"],
  ),
  run: (a, c) => {
    const reportId = opt(a, "reportId");
    if (!reportId && (typeof a.definition !== "object" || a.definition === null))
      throw new Error("give reportId or definition");
    return mgmt(
      c,
      `/analytics/explain?${orgQuery(orgOf(a, c))}`,
      post({
        report: reportId ?? { definition: a.definition },
        from: str(a, "from"),
        to: str(a, "to"),
        ...(opt(a, "compareFrom") ? { compareFrom: opt(a, "compareFrom") } : {}),
        ...(opt(a, "compareTo") ? { compareTo: opt(a, "compareTo") } : {}),
        ...(Array.isArray(a.dimensions) ? { dimensions: a.dimensions } : {}),
        ...(typeof a.top === "number" ? { top: a.top } : {}),
      }),
    );
  },
};
