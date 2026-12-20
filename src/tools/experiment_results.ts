import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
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
    "before_after_uncorrected when fewer than 30 comparison items exist. A draft has no readout (409). " +
    "Revenue metrics also carry revenue_reporting in the org's reporting currency (with fx, the rates " +
    "read), and conversion, count and sum metrics are variance-reduced (CUPED) when there is history: " +
    "each metric's variance_reduction says whether it was. by splits the readout by a dimension " +
    "(country, device, attr.<key>, subject_age ...; at most 20 groups, p-values corrected for the " +
    "number of comparisons; never a ship decision); from and to limit the range; interval=day " +
    "returns the lift of the primary metric at the end of each day.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      by: { ...S.str, description: "Break the readout down by this dimension" },
      from: { ...S.str, description: "Only exposures and events from this date or time" },
      to: { ...S.str, description: "Only exposures and events before this date or time" },
      interval: { type: "string", enum: ["day"], description: "The effect per day" },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/results?${orgQuery(orgOf(a, c), {
        by: opt(a, "by"),
        from: opt(a, "from"),
        to: opt(a, "to"),
        interval: opt(a, "interval"),
      })}`,
    ),
};
