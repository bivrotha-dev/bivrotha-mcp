import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const weights = (what: string) => ({
  type: ["object", "null"],
  description: `${what}; event name -> weight 0 to 20, null puts an event (or the whole table) back to its default`,
  additionalProperties: { type: ["number", "null"], minimum: 0, maximum: 20 },
});

/** Group: recommendations (docs/recommendations.md): signal weights (MK-45). */
export const tool: Tool = {
  name: "set_recommend_settings",
  access: "write",
  toolset: "analytics",
  op: "PUT /recommend/settings",
  idempotent: true,
  description:
    "Change the org's signal weights, merged per consumer and event: " +
    "{signalWeights: {popularity: {offer_made: 10}}} makes an offer count 10 in popularity and " +
    "leaves every other entry as it was. A weight is 0 to 20; null resets an entry, or a whole " +
    "consumer, to the published default. sizeSystem sets the default size system (null clears " +
    "it); halfLifeDays (1 to 365) the half-life of popularity counts; impressionMemory (RC-68) " +
    "turns on the 30-day memory of what each person was shown that rules.fatigue reads (false " +
    "deletes it). Popularity follows within " +
    "the next fold, taste within five minutes, the learned model at its next nightly run. Answers " +
    "the settings as get_recommend_settings does.",
  inputSchema: obj({
    orgId: S.org,
    signalWeights: {
      type: "object",
      properties: {
        taste: weights("How much each event moves a person's interests"),
        popularity: weights("How much each event counts in popular and popular_in_segment"),
        learned: weights("How much each event counts when the lookalike model trains"),
      },
      additionalProperties: false,
    },
    sizeSystem: { type: ["string", "null"] },
    halfLifeDays: { type: ["integer", "null"], minimum: 1, maximum: 365 },
    impressionMemory: {
      type: "boolean",
      description:
        "Keep, per person and item, how often an item was shown and whether it was clicked, for 30 days, so rules.fatigue works (RC-68). Default false; false deletes what was kept.",
    },
  }),
  run: (a, c) => {
    const body: Record<string, unknown> = {};
    for (const k of ["signalWeights", "sizeSystem", "halfLifeDays", "impressionMemory"])
      if (a[k] !== undefined) body[k] = a[k];
    if (!Object.keys(body).length)
      throw new Error("give signalWeights, sizeSystem, halfLifeDays or impressionMemory");
    return mgmt(c, `/recommend/settings?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
