import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-63). */
export const tool: Tool = {
  name: "get_catalog_complements",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/complements",
  description:
    "The categories that complete a look in a catalog (GET /catalogs/complements): `map` is the manual map (category path -> the categories that go with it, best first) and `learned` the pairs buyers' same-day purchases point to, per category, with score and support. The strategy `complements` serves learned pairs only for a category no manual key covers; adopt one by copying it into set_catalog_complements. Answers {catalog, map, learned, updatedAt}.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { ...S.str, description: "Default `default`" },
      category: { ...S.str, description: "Only this category and the paths below it" },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/complements?${orgQuery(orgOf(a, c), {
        catalog: String(a.catalog ?? "default"),
        ...(a.category === undefined ? {} : { category: String(a.category) }),
      })}`,
    ),
};
