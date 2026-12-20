import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-41). */
export const tool: Tool = {
  name: "get_unmapped_categories",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/category-map/unmapped",
  description:
    "The categories of a catalog's items that no shared taxonomy node was found for, most items first, with one example item each, and the totals. The first row is the next category-map rule to write (set_category_map). Items that hold only private nodes still count as unmapped.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { ...S.str, description: "Default `default`" },
      limit: { type: "integer", minimum: 1, maximum: 200 },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/category-map/unmapped?${orgQuery(orgOf(a, c), {
        catalog: String(a.catalog ?? "default"),
        ...(a.limit === undefined ? {} : { limit: String(a.limit) }),
      })}`,
    ),
};
