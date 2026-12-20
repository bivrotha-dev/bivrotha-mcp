import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-41). */
export const tool: Tool = {
  name: "set_category_map",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/category-map",
  idempotent: true,
  description:
    "Set or delete category-map entries (PUT /catalogs/category-map, up to 1000): `entries` maps a category path as items spell it (`Trading Cards > Pokemon`) to up to 5 taxonomy nodes with weights in (0, 1], or to null to delete the entry. An item whose category is the path or below it takes those nodes (taxonomySource mapped) when it is written or re-mapped (remap_catalog). Nodes must be in the shared taxonomy and not sensitive, or be `private/<key>/<value>`; a 400 names `<category>.<node>`. Answers {entries, deleted, affectedItems}. Check with preview_catalog_mapping, then run remap_catalog.",
  inputSchema: obj(
    {
      orgId: S.org,
      entries: {
        type: "object",
        description: "category path -> {node: weight} or null",
        additionalProperties: {
          anyOf: [
            { type: "null" },
            {
              type: "object",
              additionalProperties: { type: "number", exclusiveMinimum: 0, maximum: 1 },
            },
          ],
        },
      },
    },
    ["entries"],
  ),
  run: (a, c) => mgmt(c, `/catalogs/category-map?${orgQuery(orgOf(a, c))}`, put(a.entries)),
};
