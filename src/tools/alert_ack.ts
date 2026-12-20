import { enc, json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert list). */
export const tool: Tool = {
  name: "alert_ack",
  access: "write",
  toolset: "config",
  op: "POST /observability/alerts/{id}/ack",
  description:
    "Acknowledge an alert (POST /observability/alerts/{id}/ack): it stops re-notifying but still resolves itself and the " +
    "resolved notice is still sent. note says why (up to 500 characters). Undo with unack: true. Find ids with alerts_list.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "Alert id" },
      note: { type: "string", maxLength: 500 },
      unack: {
        type: "boolean",
        description: "Take the acknowledgement (or a snooze) back instead",
      },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/observability/alerts/${enc(str(a, "id"))}/${a.unack === true ? "unack" : "ack"}?${orgQuery(orgOf(a, c))}`,
      { method: "POST", ...json(opt(a, "note") ? { note: opt(a, "note") } : {}) },
    ),
};
