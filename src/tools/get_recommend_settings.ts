import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (docs/recommendations.md): signal weights (MK-45). */
export const tool: Tool = {
  name: "get_recommend_settings",
  access: "read",
  toolset: "analytics",
  op: "GET /recommend/settings",
  description:
    "Signal weights of the org: how much each event (item_viewed, item_shared, item_saved, " +
    "item_added, offer_made, bid_placed, purchase) counts toward taste, popularity and the learned " +
    "model, as in effect (the published defaults with the org's own entries on top), the " +
    "defaults, the default size system and the popularity half-life.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/recommend/settings?${orgQuery(orgOf(a, c))}`),
};
