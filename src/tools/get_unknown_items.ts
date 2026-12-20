import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (EV-55). */
export const tool: Tool = {
  name: "get_unknown_items",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/unknown-items",
  description:
    "Item ids that events named (an item_ref field, or the item_id of the standard item events) and no catalog holds, most recently named first, with how many events named each, when first and last, and the last event name. A row goes when the catalog receives the id. Without `catalog` the answer covers every catalog.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { ...S.str, description: "Only this catalog" },
      limit: { type: "integer", minimum: 1, maximum: 200 },
      cursor: { ...S.str, description: "nextCursor of the previous page" },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/unknown-items?${orgQuery(orgOf(a, c), {
        ...(a.catalog === undefined ? {} : { catalog: String(a.catalog) }),
        ...(a.limit === undefined ? {} : { limit: String(a.limit) }),
        ...(a.cursor === undefined ? {} : { cursor: String(a.cursor) }),
      })}`,
    ),
};
