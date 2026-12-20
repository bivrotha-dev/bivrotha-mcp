import { enc, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations. RC-87: the result of an offline evaluation. */
export const tool: Tool = {
  name: "recommend_evaluation_get",
  access: "read",
  toolset: "analytics",
  op: "GET /recommend/evaluations/{id}",
  description:
    "Read an offline evaluation of a recommendation slot configuration (recommend_evaluation_start): one by evaluationId, else the latest 50. status is queued, running, done or failed (error says why; timed_out = over 30 minutes). When done, result has candidate and baseline metrics (hitRate, mrr, attributeHitRate per brand/category/size/priceBand/owner/productKey, coverage, ownerTop10Share, ownerGini, novelty) and delta = candidate minus baseline. On a catalog of one-of-a-kind items read attributeHitRate: the exact item is rarely recommended again.",
  inputSchema: obj({
    orgId: S.org,
    evaluationId: { ...S.uuid, description: "Omit to list the latest 50" },
  }),
  run: (a, c) => {
    const id = opt(a, "evaluationId");
    return mgmt(c, `/recommend/evaluations${id ? `/${enc(id)}` : ""}?${orgQuery(orgOf(a, c))}`);
  },
};
