import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_group_token_policy",
  access: "read",
  toolset: "keys",
  op: "GET /group-tokens/policy",
  description:
    "The organisation's group token policy (GET /group-tokens/policy): whether tokens are on, the group traits, relationship trait keys and analytics attributes a token may read, the smallest count shown (smaller ones are banded), the longest lifetime and revokedBefore. An organisation that never set one has tokens off.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/group-tokens/policy?${orgQuery(orgOf(a, c))}`),
};
