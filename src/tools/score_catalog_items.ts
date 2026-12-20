import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (MK-38). */
export const tool: Tool = {
  name: "score_catalog_items",
  access: "read",
  toolset: "catalog",
  op: "POST /catalogs/items/score",
  description:
    "Score draft items before they are listed (POST /catalogs/items/score, up to 100): the " +
    "catalog's trained sell-through model answers each item's probability of selling within the " +
    "catalog's horizon and the factors that moved it (for example a price 30% above the median of " +
    "similar sold items). Stores nothing. 409 model_not_ready when the catalog has no model yet " +
    "(it needs 500 listed items with sales). Items already in the catalog carry sellScore in " +
    "list_catalog_items.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: S.str,
      items: {
        type: "array",
        maxItems: 100,
        items: {
          type: "object",
          properties: {
            id: S.str,
            title: S.str,
            price: { type: "number" },
            currency: S.str,
            brand: S.str,
            category: S.str,
            attributes: { type: "object" },
          },
          required: ["title"],
        },
      },
    },
    ["items"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/items/score?${orgQuery(orgOf(a, c))}`,
      post({ catalog: a.catalog ?? "default", items: a.items }),
    ),
};
