import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations. REC-15, RC-86: the model cards with their offline quality per catalog. */
export const tool: Tool = {
  name: "recommend_strategies",
  access: "read",
  toolset: "analytics",
  op: "GET /recommend/strategies",
  description:
    "Model cards of the recommendation strategies: what each uses and needs, its refresh, 30-day live quality and the daily offline replay on one catalog (`catalog`; default the org's only catalog, else default). offline has hitRate (the held-out item itself in the top k), mrr, attributeHitRate (share of people whose top k held an item sharing the held-out item's brand, category, size, priceBand, owner or productKey), coverage, ownerTop10Share, ownerGini and novelty; offlineByCatalog has every catalog's. Cards of viewed_together, bought_together, for_you, popular_in_segment and lookalike also carry `level`: the catalog's pairLevel (`configured`), what the last 30 days served from the item's own counts and from its product group's (`served`), and how many items carry a group key (`groupKeyCoverage`: sent, from brand and category, none). Compare with the popular baseline; on one-of-a-kind items read attributeHitRate, not hitRate.",
  inputSchema: obj({
    orgId: S.org,
    catalog: { type: "string", description: "The catalog the offline numbers are for" },
  }),
  run: (a, c) =>
    mgmt(c, `/recommend/strategies?${orgQuery(orgOf(a, c), { catalog: opt(a, "catalog") })}`),
};
