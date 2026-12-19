import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics. */
export const tool: Tool = {
  name: "query_analytics",
  access: "read",
  description:
    "Analytics: kind=series (event count over time; event, grain hour|day, default day), funnel (2-5 steps, windowSeconds), usage (events per day by outcome; days), breakdown (event split by one dimension `by`: country, source, utm_source, segment, attr.<key>, trait.<key>, flag.<key>...) or query (a full JSON query in `query`: groupBy, filters, measure; see docs/analytics.md). from/to are RFC 3339 times.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { enum: ["series", "funnel", "usage", "breakdown", "query"] },
      by: S.str,
      query: {
        type: "object",
        description: "POST /analytics/query body (event, groupBy, filters, measure, limit)",
      },
      event: S.str,
      steps: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      grain: { enum: ["hour", "day", "h", "d", "hourly", "daily"], default: "day" },
      windowSeconds: { type: "integer", minimum: 1 },
      days: { type: "integer", minimum: 1, maximum: 366 },
      propertyId: S.property,
    },
    ["kind"],
  ),
  run: (a, c) => {
    const org = orgOf(a, c);
    const kind = str(a, "kind");
    if (kind === "usage")
      return mgmt(
        c,
        `/usage?${orgQuery(org, {
          days: a.days === undefined ? undefined : String(a.days),
          propertyId: opt(a, "propertyId"),
        })}`,
      );
    const range = { from: opt(a, "from"), to: opt(a, "to") };
    if (kind === "series")
      return mgmt(
        c,
        `/analytics/series?${orgQuery(org, { event: str(a, "event"), grain: opt(a, "grain"), ...range })}`,
      );
    if (kind === "funnel") {
      if (!Array.isArray(a.steps) || a.steps.length < 2)
        throw new Error("steps needs 2 to 5 event names");
      return mgmt(
        c,
        `/analytics/funnel?${orgQuery(org, {
          steps: a.steps.join(","),
          windowSeconds: a.windowSeconds === undefined ? undefined : String(a.windowSeconds),
          ...range,
        })}`,
      );
    }
    if (kind === "breakdown")
      return mgmt(
        c,
        `/analytics/breakdown?${orgQuery(org, { event: opt(a, "event"), by: str(a, "by"), propertyId: opt(a, "propertyId"), ...range })}`,
      );
    if (kind === "query") {
      const q = a.query && typeof a.query === "object" ? (a.query as Record<string, unknown>) : {};
      return mgmt(c, `/analytics/query?${orgQuery(org)}`, {
        method: "POST",
        body: JSON.stringify({ ...range, ...q }),
      });
    }
    throw new Error("kind must be series, funnel, usage, breakdown or query");
  },
};
