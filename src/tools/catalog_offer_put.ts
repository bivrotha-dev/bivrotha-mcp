import { mgmt, obj, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: listing offers of catalog items, one item on several channels (MK-72). */
export const tool: Tool = {
  name: "catalog_offer_put",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/offers",
  description:
    "Replace the listing offers of one catalog item (at most 32; an empty list removes them): the places it is on sale, each with a `channel` (a lower-case slug you choose, such as own-shop), `url`, `price`, `currency`, `available` (default true), `listedAt` and `externalId` (the channel's own id for the listing; the item id stays the catalog id). While an item has offers its availability follows them: true when any offer is available, so an item sold out on one channel stays on sale on the others. An item with no offers keeps its own availability. recommend `filters.channels` then keeps the items listed on those channels and returns the matching `offer` (read it for that channel's price and link). To remove one channel, send the list without it. The item must exist (404 otherwise); the same list can be sent as `offers` on upsert_catalog_items.",
  inputSchema: obj(
    {
      catalog: S.str,
      id: { type: "string", minLength: 1, maxLength: 256, description: "The catalog item id" },
      offers: {
        type: "array",
        maxItems: 32,
        items: {
          type: "object",
          properties: {
            channel: { type: "string", pattern: "^[a-z0-9][a-z0-9_.-]{0,63}$" },
            url: { type: "string" },
            price: { type: "number", minimum: 0 },
            currency: { type: "string", pattern: "^[A-Z]{3}$" },
            available: { type: "boolean" },
            listedAt: { type: "string", description: "RFC 3339" },
            externalId: { type: "string", maxLength: 256 },
          },
          required: ["channel"],
        },
      },
    },
    ["id", "offers"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/catalogs/offers",
      put({ catalog: a.catalog ?? "default", id: a.id, offers: a.offers }),
    ),
};
