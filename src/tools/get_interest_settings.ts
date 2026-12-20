import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_interest_settings",
  access: "read",
  toolset: "people",
  op: "GET /interests/settings",
  description:
    "How the org's interests are built (GET /interests/settings), every default filled in: " +
    "eventWeights and defaultEventWeight (how much one event adds), halfLifeDays and " +
    "defaultPrivateHalfLifeDays (how fast a private interest fades), purchaseEvents, afterPurchase " +
    "(what a purchase does to an interest: boost, neutral or satisfied for N days) and " +
    "interestAttributes (the event attributes that become private kinds: brand, category, era, color, " +
    "price bands ...). The formula is score = min(1, sum of weight x 0.5^(age/halfLife)). " +
    "Change them with set_interest_settings.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/interests/settings?${orgQuery(orgOf(a, c))}`),
};
