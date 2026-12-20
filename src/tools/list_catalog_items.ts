import { mgmt, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (REC-3). */
export const tool: Tool = {
  name: "list_catalog_items",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/items",
  description:
    "Page a recommendation catalog's items (catalog defaults to `default`), or one item by id. " +
    "An item the catalog's sell-through score has scored carries sellScore " +
    "{probability, horizonDays, scoredAt, factors} (factors: up to three {feature, value, effect, text}).",
  inputSchema: obj({
    catalog: S.str,
    id: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    fields: { ...S.str, description: "`vector` also returns each item's vector" },
  }),
  run: (a, c) => {
    const q = new URLSearchParams({ catalog: String(a.catalog ?? "default") });
    for (const k of ["id", "cursor", "limit", "fields"])
      if (a[k] !== undefined) q.set(k, String(a[k]));
    return mgmt(c, `/catalogs/items?${q}`);
  },
};
