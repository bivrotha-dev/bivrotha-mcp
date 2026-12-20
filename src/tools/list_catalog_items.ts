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
    "{probability, horizonDays, scoredAt, factors} (factors: up to three {feature, value, effect, text}). " +
    "With owner, available, taxonomySource, updatedSince, search (2+ characters), sort or countOnly it is a filtered listing " +
    "{items, total, nextCursor} (taxonomySource `none` = the items no taxonomy node was found for); countOnly answers {catalog, count}.",
  inputSchema: obj({
    catalog: S.str,
    id: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    fields: { ...S.str, description: "`vector` also returns each item's vector" },
    owner: { ...S.str, description: "Only this seller's items (comma = any of)" },
    category: S.str,
    brand: S.str,
    available: { type: "boolean" },
    taxonomySource: { type: "string", enum: ["auto", "manual", "mapped", "none"] },
    updatedSince: { type: "string", description: "RFC 3339" },
    search: { ...S.str, description: "Substring of title or id, 2+ characters" },
    sort: { ...S.str, description: "id, updatedAt or createdAt; a leading - descends" },
    countOnly: { type: "boolean", description: "Answer only the exact number of matching items" },
  }),
  run: (a, c) => {
    const q = new URLSearchParams({ catalog: String(a.catalog ?? "default") });
    for (const k of ["id", "cursor", "limit", "fields", "updatedSince", "search", "sort"])
      if (a[k] !== undefined) q.set(k, String(a[k]));
    for (const k of ["owner", "category", "brand", "available", "taxonomySource"])
      if (a[k] !== undefined) q.set(`filter[${k}]`, String(a[k]));
    if (a.countOnly) q.set("count", "only");
    return mgmt(c, `/catalogs/items?${q}`);
  },
};
