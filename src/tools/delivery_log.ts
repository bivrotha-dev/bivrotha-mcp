import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

const SOURCES = ["event_webhook", "destination", "management_webhook", "alert"];

/** Group: observability (OP-87). */
export const tool: Tool = {
  name: "delivery_log",
  access: "read",
  toolset: "config",
  op: "GET /observability/deliveries",
  description:
    "The delivery log of one source, newest first: event_webhook (default, with the outbox lag), destination, management_webhook or alert (sends of alerts to channels). Every row has the same shape (attempt, httpStatus, error, durationMs, outcome sent|retry|failed, at) plus kind, targetId and targetName. Page with before = the last row's id. delivery_log_stats bins it over time.",
  inputSchema: obj({
    orgId: S.org,
    source: { type: "string", enum: SOURCES },
    outcome: { type: "string", enum: ["sent", "retry", "failed"] },
    endpointId: { type: "string", description: "Only this target" },
    before: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/observability/deliveries?${orgQuery(orgOf(a, c), {
        source: opt(a, "source"),
        outcome: opt(a, "outcome"),
        endpointId: opt(a, "endpointId"),
        before: num(a, "before"),
        limit: num(a, "limit"),
      })}`,
    ),
};
