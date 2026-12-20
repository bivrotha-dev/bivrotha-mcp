import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "metrics_get",
  access: "read",
  toolset: "config",
  op: "GET /observability/metrics",
  description:
    "The org's metrics as JSON (GET /observability/metrics?format=json): requests and their durations by route " +
    "and status, events by fate, event-to-profile delay, destination and webhook deliveries, destination queue, " +
    "quota used and limit, 429 rejections and open alerts. The same numbers an OpenMetrics scraper reads as " +
    "OpenMetrics text at that route. Reused for 15 seconds; 60 calls a minute per token.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/observability/metrics?${orgQuery(orgOf(a, c), { format: "json" })}`),
};
