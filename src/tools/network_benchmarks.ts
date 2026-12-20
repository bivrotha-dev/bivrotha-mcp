import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network.md#benchmarks-and-network-insights). */
export const tool: Tool = {
  name: "network_benchmarks",
  access: "read",
  toolset: "config",
  op: "GET /network-insights/benchmarks",
  description:
    "Niche cohort benchmarks (differentially private quantiles, cohorts of 50 or more) beside the org's own values and standing, computed from the org's production properties that share with the network. `cohorts` lists the niche cohorts the org feeds with a size band (under 10, 10-19, 20-49, 50+). With series: true each row also has its course over from..to (default the last 90 days, at most 730) by interval day, week or month. 403 consent_required until an org owner turns benchmark contribution on.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      series: { type: "boolean", description: "Add each metric's course over the window" },
      from: { type: "string", description: "First UTC day of a series (YYYY-MM-DD)" },
      to: { type: "string", description: "Last UTC day of a series (default today)" },
      interval: { enum: ["day", "week", "month"], description: "Grain of a series (default day)" },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/network-insights/benchmarks?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        series: a.series ? "1" : undefined,
        from: opt(a, "from"),
        to: opt(a, "to"),
        interval: opt(a, "interval"),
      })}`,
    ),
};
