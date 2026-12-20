import { mgmt, obj, orgOf, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: privacy (docs/consent/retention-schedule.md). */
export const tool: Tool = {
  name: "retention_stores_set",
  access: "sensitive",
  toolset: "config",
  op: "PUT /retention/stores",
  idempotent: true,
  preview: (a) =>
    a.days === null || a.days === undefined
      ? `Put the ${String(a.store)} store back to its default retention.`
      : `Keep the ${String(a.store)} store ${String(a.days)} days: older rows are deleted by the next hourly run.`,
  description:
    "Set how long one store keeps its data (PUT /retention/stores), or go back to its default with days null. Data older than the days is deleted by the next hourly run and cannot be recovered, so this needs the user's confirmation (confirmationToken). Read retention_stores_get first for each store's range: a fixed store answers store_not_configurable, days outside the range answer days_out_of_range, and more days than the default needs the Extended retention plan (plan_upgrade_required).",
  inputSchema: obj(
    {
      orgId: S.org,
      store: { type: "string", description: "A store name from retention_stores_get" },
      days: {
        type: ["integer", "null"],
        minimum: 0,
        description: "Days to keep, within the store's range; null = the default",
      },
      confirm: S.confirm,
    },
    ["store", "days"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/retention/stores",
      put({ orgId: orgOf(a, c), store: str(a, "store"), days: a.days ?? null }),
    ),
};
