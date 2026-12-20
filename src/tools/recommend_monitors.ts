import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const ACTIONS = ["list", "create", "pause", "resume", "delete"];
const METRICS = ["rec_fallback_share", "rec_ctr_drop", "catalog_stale", "rec_fold_late"];

/** Group: recommendations (docs/recommendations.md, section 12): alerts on recommendation quality (RC-89). */
export const tool: Tool = {
  name: "recommend_monitors",
  access: "write",
  toolset: "audiences",
  output: OUT.recommend_monitors,
  description:
    "Alerts on recommendation quality. list the monitors, create one, pause or resume one, or delete one. Metrics and their params: rec_fallback_share {slot, threshold 0..1, windowHours 1..24, minAnswers (default 100), fallback?} alerts when that share of the slot's answers were fallbacks; rec_ctr_drop {slot?, strategy?, dropPct 1..100, minShown (default 1000)} when the last 7 days' click-through is that percent below the 7 days before; catalog_stale {catalog, minutes 5..10080} when no item of the catalog was written for that long; rec_fold_late {minutes 10..1440} when interactions wait that long for the co-visit fold. channels: [{kind: 'email', to} | {kind: 'webhook', url}]. sourceId or keyId with silentMinutes adds a silence check; activeHours limits the check to UTC hours. An alert is sent once when a monitor changes into breach, and again only after it was back to ok.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ACTIONS },
      monitorId: S.uuid,
      name: S.str,
      metric: { type: "string", enum: METRICS },
      params: { type: "object", description: "The metric's settings (see the description)" },
      sourceId: {
        type: "string",
        format: "uuid",
        description: "With silentMinutes: a source to watch for silence",
      },
      keyId: {
        type: "string",
        format: "uuid",
        description: "With silentMinutes: an API key to watch for silence",
      },
      silentMinutes: {
        type: "integer",
        minimum: 5,
        maximum: 1440,
        description: "Also alert when the sourceId or keyId had no event for this long",
      },
      activeHours: {
        type: "object",
        description: "UTC hours inside which the monitor is checked",
        properties: {
          fromHour: { type: "integer", minimum: 0, maximum: 23 },
          toHour: { type: "integer", minimum: 0, maximum: 23 },
        },
        required: ["fromHour", "toHour"],
      },
      channels: { type: "array", items: { type: "object" }, minItems: 1, maxItems: 10 },
      confirm: S.confirm,
    },
    ["action"],
  ),
  sensitiveWhen: (a) => a.action === "delete",
  preview: (a) => `Delete monitor ${String(a.monitorId)} and its alert history.`,
  run: (a, c) => {
    const org = orgOf(a, c);
    const action = str(a, "action");
    if (action === "list") return mgmt(c, `/recommend/monitors?${orgQuery(org)}`);
    if (action === "create")
      return mgmt(c, "/recommend/monitors", {
        method: "POST",
        ...json({
          orgId: org,
          name: str(a, "name"),
          metric: str(a, "metric"),
          params: a.params ?? {},
          ...(a.sourceId ? { target: { type: "source", sourceId: a.sourceId } } : {}),
          ...(a.keyId ? { target: { type: "key", keyId: a.keyId } } : {}),
          ...(a.silentMinutes ? { silentMinutes: a.silentMinutes } : {}),
          ...(a.activeHours ? { activeHours: a.activeHours } : {}),
          channels: a.channels,
        }),
      });
    const id = str(a, "monitorId");
    if (action === "delete")
      return mgmt(c, `/analytics/monitors/${id}?${orgQuery(org)}`, { method: "DELETE" });
    if (action === "pause" || action === "resume")
      return mgmt(c, `/analytics/monitors/${id}`, {
        method: "PATCH",
        ...json({ orgId: org, paused: action === "pause" }),
      });
    throw new Error(`action must be one of ${ACTIONS.join(", ")}`);
  },
};
