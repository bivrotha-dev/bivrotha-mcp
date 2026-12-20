import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert list). */
export const tool: Tool = {
  name: "alert_snooze",
  access: "write",
  toolset: "config",
  op: "POST /observability/alerts/{id}/snooze",
  description:
    "Snooze an alert (POST /observability/alerts/{id}/snooze) for minutes (5 to 10080) or until a time: no notice before " +
    "then, afterwards one notice if it still fires. It still resolves itself while snoozed. Give minutes or until, not both.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "Alert id" },
      minutes: { type: "integer", minimum: 5, maximum: 10080 },
      until: { type: "string", format: "date-time" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/observability/alerts/${enc(str(a, "id"))}/snooze?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json(a.until !== undefined ? { until: a.until } : { minutes: a.minutes }),
    }),
};
