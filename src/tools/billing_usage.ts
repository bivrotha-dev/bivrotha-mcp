import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "billing_usage",
  access: "read",
  toolset: "billing",
  op: "GET /billing/usage",
  description:
    "Where a meter's usage came from (GET /billing/usage): one meter by up to two of property, key, " +
    "route, environment, day or label:<key>, with the total over the range. Lookups " +
    "(activation_calls) and the non-production meters (dev_activation_calls, dev_accepted_events) are " +
    "counted at the edge by every dimension; accepted_events by property or day is the billed number " +
    "and by key, route or environment is what the edge received; monthly_active_profiles groups by " +
    "property or day; cleanroom_runs by day. from and to are UTC days (default: this month so far, at " +
    "most 13 months). Counting by key, route and environment starts when the edge that writes it is deployed.",
  inputSchema: obj(
    {
      orgId: S.org,
      meter: {
        type: "string",
        enum: [
          "accepted_events",
          "monthly_active_profiles",
          "activation_calls",
          "dev_activation_calls",
          "dev_accepted_events",
          "cleanroom_runs",
        ],
      },
      groupBy: {
        type: "string",
        description:
          "Up to two comma-separated dimensions: property, key, route, environment, day, label:<key>. Default: one total.",
      },
      from: { type: "string", format: "date", description: "First day, YYYY-MM-DD (UTC)" },
      to: { type: "string", format: "date", description: "Last day, YYYY-MM-DD (UTC), inclusive" },
    },
    ["meter"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/billing/usage?${orgQuery(orgOf(a, c), {
        meter: opt(a, "meter"),
        groupBy: opt(a, "groupBy"),
        from: opt(a, "from"),
        to: opt(a, "to"),
      })}`,
    ),
};
