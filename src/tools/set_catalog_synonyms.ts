import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-41). */
export const tool: Tool = {
  name: "set_catalog_synonyms",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/synonyms",
  idempotent: true,
  description:
    "Set or delete synonyms (PUT /catalogs/synonyms, up to 2000): `entries` maps a term to 1-10 terms it expands to, or to null to delete it. When an item's title, category, brand or attribute holds every word of the term, the expansions' words count too when the item is mapped (`via: synonym`). Expansions do not chain. Items take it up when written or re-mapped (remap_catalog). Answers {entries, deleted}.",
  inputSchema: obj(
    {
      orgId: S.org,
      entries: {
        type: "object",
        description: "term -> [expansions] or null",
        additionalProperties: {
          anyOf: [
            { type: "null" },
            { type: "array", minItems: 1, maxItems: 10, items: { type: "string", maxLength: 64 } },
          ],
        },
      },
    },
    ["entries"],
  ),
  run: (a, c) => mgmt(c, `/catalogs/synonyms?${orgQuery(orgOf(a, c))}`, put(a.entries)),
};
