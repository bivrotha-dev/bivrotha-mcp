import { mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/recipes/new-listing-audience.md): who an item suits; aggregates, never ids. */
export const tool: Tool = {
  name: "lookalike_item_audience",
  toolset: "analytics",
  access: "read",
  op: "POST /lookalike/item-audience",
  description:
    "Who an item suits: send a catalog itemId (and catalog) or attributes for a listing that is not in the catalog. Returns the audience size a saved affinity audience would hold (50 or more, else status insufficient_support with no numbers), and from the lookalike index the arrival sources (utm source shares), segment rates and conversion against the base rate. Special categories are never used. It saves nothing: create the audience with `bivrotha lookalike item-audience --save` or POST /lookalike/item-audience with save.",
  inputSchema: obj({
    orgId: S.org,
    catalog: { type: "string", description: "Catalog name, default `default`" },
    itemId: { type: "string", description: "A catalog item; give this or attributes" },
    attributes: {
      type: "object",
      description:
        'A listing not in the catalog: {"taxonomy":{"commerce.fashion":1},"category":"Dresses","brand":"Acme","size":"M"}; without taxonomy the category is mapped to nodes',
    },
    minCosine: {
      type: "number",
      description: "How close a profile's interests must be to the item's, 0 to 1 (default 0.6)",
    },
  }),
  run: (a, c) => {
    const b: Record<string, unknown> = {};
    if (opt(a, "catalog")) b.catalog = opt(a, "catalog");
    if (opt(a, "itemId")) b.itemId = opt(a, "itemId");
    if (a.attributes && typeof a.attributes === "object") b.attributes = a.attributes;
    if (typeof a.minCosine === "number") b.minCosine = a.minCosine;
    return mgmt(c, `/lookalike/item-audience?${orgQuery(orgOf(a, c))}`, post(b));
  },
};
