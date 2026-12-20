import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert list). */
export const tool: Tool = {
  name: "alerts_list",
  access: "read",
  toolset: "config",
  op: "GET /observability/alerts",
  description:
    "List alert instances (GET /observability/alerts): state open (default), acked, snoozed, resolved or all, filtered by " +
    "propertyId, kind, severity and since. Each has an id (for alert_ack and alert_snooze), the fingerprint the alert webhook " +
    "carries, when it opened, how often it was sent and, when resolved, when. Analytics monitor alerts (monitor_drop, " +
    "monitor_spike) are in the same list. Pass nextCursor back as cursor for the next page.",
  inputSchema: obj({
    orgId: S.org,
    state: { enum: ["open", "acked", "snoozed", "resolved", "all"] },
    propertyId: S.property,
    kind: { type: "string" },
    severity: { enum: ["info", "warning", "critical"] },
    since: { type: "string", format: "date-time" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/observability/alerts?${orgQuery(
        orgOf(a, c),
        Object.fromEntries(
          ["state", "propertyId", "kind", "severity", "since", "limit", "cursor"].map((k) => [
            k,
            a[k] === undefined ? undefined : String(a[k]),
          ]),
        ),
      )}`,
    ),
};
