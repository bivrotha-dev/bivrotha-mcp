import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (docs/guides/catalog-triggers.md): catalog triggers (RC-93). */
export const tool: Tool = {
  name: "get_catalog_triggers",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/triggers",
  description:
    "The five events the platform sends when a catalog item changes (item_price_dropped, " +
    "item_back_in_stock, item_sold, new_item_from_followed_owner, item_matched), each with its " +
    "switch, its settings as in effect, the last catalog change it has read, its lag and, for the " +
    "last 24 hours and 7 days, the changes read, the events sent and the people left out by reason " +
    "(consent, trigger_cap, subject_cap, no_property). Also the cap across all triggers and the defaults.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/catalogs/triggers?${orgQuery(orgOf(a, c))}`),
};
