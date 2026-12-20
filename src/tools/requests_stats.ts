import { list, mgmt, obj, opt, orgOf, orgQuery, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "requests_stats",
  access: "read",
  toolset: "config",
  op: "GET /requests/stats",
  description:
    "Request counts, errors and p50/p95 latency per hour or 5 minutes (GET /requests/stats), from 5-minute " +
    "aggregates kept 400 days, so a long range is cheap. groupBy is any subset of route, status, key, " +
    "property, source. since defaults to 24 hours ago, until to now; at most 31 days with bucket hour, 3 with 5m. " +
    "Percentiles are estimated from a histogram (10, 25, 50, 100, 250, 500, 1000, 2500, 5000 ms).",
  inputSchema: obj({
    orgId: S.org,
    since: { type: "string", format: "date-time" },
    until: { type: "string", format: "date-time" },
    bucket: { type: "string", enum: ["hour", "5m"] },
    groupBy: {
      ...strs,
      items: { type: "string", enum: ["route", "status", "key", "property", "source"] },
    },
    source: { type: "string", enum: ["api", "edge"] },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/requests/stats?${orgQuery(orgOf(a, c), {
        since: opt(a, "since"),
        until: opt(a, "until"),
        bucket: opt(a, "bucket"),
        groupBy: list(a, "groupBy"),
        source: opt(a, "source"),
      })}`,
    ),
};
