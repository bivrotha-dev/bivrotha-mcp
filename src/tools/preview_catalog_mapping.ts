import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-41). */
export const tool: Tool = {
  name: "preview_catalog_mapping",
  access: "read",
  toolset: "catalog",
  op: "POST /catalogs/items/preview",
  description:
    "Show what up to 100 items would be mapped to in the shared taxonomy, and why (POST /catalogs/items/preview). Each answer has the taxonomy, taxonomySource (manual, mapped or auto), `unmapped` and `matches`: the node, its weight, how it was reached (label, parent, category_map, synonym or value_map) and the item words behind it. Stores nothing. Use it before set_category_map or set_catalog_synonyms to see what a rule would change, and after to check it.",
  inputSchema: obj(
    {
      orgId: S.org,
      items: {
        type: "array",
        minItems: 1,
        maxItems: 100,
        items: {
          type: "object",
          properties: {
            id: S.str,
            title: S.str,
            category: { ...S.str, description: "A path as items spell it, e.g. `Shoes > Running`" },
            brand: S.str,
            description: S.str,
            attributes: { type: "object" },
          },
          required: ["id"],
        },
      },
    },
    ["items"],
  ),
  run: (a, c) =>
    mgmt(c, `/catalogs/items/preview?${orgQuery(orgOf(a, c))}`, post({ items: a.items })),
};
