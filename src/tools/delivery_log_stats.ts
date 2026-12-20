import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (OP-87). */
export const tool: Tool = {
  name: "delivery_log_stats",
  access: "read",
  toolset: "config",
  op: "GET /observability/deliveries/stats",
  description:
    "Counts, success rate and latency of the delivery log per target and time bucket: for each destination, webhook endpoint, management webhook or alert channel (by source) and each hour or 5 minutes, the attempts sent, retry and failed, successRate (sent over all attempts) and p50Ms and p95Ms (null where the source records no duration). since defaults to 24 hours ago and reaches back 31 days with hourly buckets, 3 days with 5-minute ones.",
  inputSchema: obj({
    orgId: S.org,
    source: {
      type: "string",
      enum: ["event_webhook", "destination", "management_webhook", "alert"],
    },
    targetId: { type: "string", description: "Only this target" },
    since: { type: "string", format: "date-time" },
    bucket: { type: "string", enum: ["hour", "5m"] },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/observability/deliveries/stats?${orgQuery(orgOf(a, c), {
        source: opt(a, "source"),
        targetId: opt(a, "targetId"),
        since: opt(a, "since"),
        bucket: opt(a, "bucket"),
      })}`,
    ),
};
