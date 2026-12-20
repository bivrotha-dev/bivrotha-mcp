import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, routing). */
export const tool: Tool = {
  name: "alert_channel_update",
  access: "write",
  toolset: "config",
  op: "PATCH /observability/channels/{id}",
  description:
    "Change an alert channel (PATCH /observability/channels/{id}): its name, target, on/off, or the filter that decides " +
    'which alerts it receives. filter keys propertyIds, environments (e.g. ["prod"]), kinds and minSeverity ' +
    "(info, warning, critical); a key left out matches everything. A filter that is too narrow silently drops alerts: " +
    "check with alert_channel_test after changing it, and alert_rules_get warns when critical alerts of a property reach no channel.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "Channel id" },
      name: { type: "string", maxLength: 120 },
      target: { type: "string", description: "A new email address or public https webhook URL" },
      active: { type: "boolean" },
      filter: {
        type: "object",
        properties: {
          propertyIds: { type: "array", items: S.uuid, maxItems: 100 },
          environments: { type: "array", items: { type: "string" }, maxItems: 10 },
          kinds: { type: "array", items: { type: "string" } },
          minSeverity: { enum: ["info", "warning", "critical"] },
        },
      },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/observability/channels/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(
        Object.fromEntries(
          ["name", "target", "active", "filter"]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    }),
};
