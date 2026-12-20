import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-92). */
export const tool: Tool = {
  name: "list_computed_trait_sets",
  access: "read",
  toolset: "people",
  op: "GET /computed-traits/sets",
  description:
    "The installable sets of computed traits (GET /computed-traits/sets): listing_priors (what a seller usually lists, at what price and what buyers accept) and conversation_signals (message volume, intent mix, response time). Each says its version, the events it reads (requires), its trait names and how many of them the org already has (installedTraits, installedVersion).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/computed-traits/sets?${orgQuery(orgOf(a, c))}`),
};
