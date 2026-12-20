import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-63). */
export const tool: Tool = {
  name: "set_catalog_complements",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/complements",
  idempotent: true,
  description:
    'Write the map of categories that go with each category (PUT /catalogs/complements, up to 500 categories with 1-20 complements each): `map` is {"Tops": ["Bottoms", "Shoes"]}, best first; a key and a value are category path prefixes matched without case on whole " > " segments and the longest key wins. `mode` replace (default) makes it the whole manual map, merge changes only the categories named and null deletes one. The strategy `complements` ranks the items of those categories for an anchor item. Answers {catalog, categories, complements, deleted}; read the result with get_catalog_complements.',
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { ...S.str, description: "Default `default`" },
      map: {
        type: "object",
        maxProperties: 500,
        description:
          "category path -> the category paths that go with it (null deletes it in merge mode)",
        additionalProperties: {
          anyOf: [
            { type: "null" },
            {
              type: "array",
              minItems: 1,
              maxItems: 20,
              items: { type: "string", minLength: 1, maxLength: 512 },
            },
          ],
        },
      },
      mode: { type: "string", enum: ["replace", "merge"] },
    },
    ["map"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/complements?${orgQuery(orgOf(a, c))}`,
      put({
        catalog: a.catalog ?? "default",
        map: a.map,
        ...(a.mode === undefined ? {} : { mode: a.mode }),
      }),
    ),
};
