import { enc, mgmt, obj, opt, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: listing offers of catalog items, one item on several channels (MK-72). */
export const tool: Tool = {
  name: "catalog_offer_list",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/offers",
  description:
    "The listing offers of one catalog item: where it is on sale, each offer with its channel, url, price, currency, available, listedAt and externalId (the channel's own id), plus the item's availability, which is true while any offer is available. Without `id` it lists the channels the catalog's offers are on, with how many offers and how many are available, so you can see which channels recommend `filters.channels` can name. An item with no offers keeps its own price, url and availability. Change offers with catalog_offer_put.",
  inputSchema: obj({
    catalog: S.str,
    id: {
      type: "string",
      minLength: 1,
      maxLength: 256,
      description:
        "The catalog item id (not a channel's listing id); leave out for the channel list",
    },
  }),
  run: (a, c) => {
    const q = [`catalog=${enc(opt(a, "catalog") ?? "default")}`];
    if (opt(a, "id")) q.push(`id=${enc(str(a, "id"))}`);
    return mgmt(c, `/catalogs/offers?${q.join("&")}`);
  },
};
