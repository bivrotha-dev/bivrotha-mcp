import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (FLG-2, MK-37). */
export const tool: Tool = {
  name: "experiment_results",
  access: "read",
  toolset: "analytics",
  op: "GET /experiments/{id}/results",
  description:
    "The readout of an experiment (GET /experiments/{id}/results): per variant the exposed " +
    "subjects (for an item experiment the items and exposures), the primary metric, lift, p-value " +
    "and the decision (keep_running, ship_winner, no_difference, rollback). An item experiment " +
    "(unit item) also lists every metric by name (for example favorite_rate, views_per_day); a " +
    "sequential design carries adjusted_lift and trend.corrected, and warnings " +
    "before_after_uncorrected when fewer than 30 comparison items exist. A draft has no readout (409).",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) => mgmt(c, `/experiments/${enc(str(a, "id"))}/results?${orgQuery(orgOf(a, c))}`),
};
