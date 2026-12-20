import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-36). */
export const tool: Tool = {
  name: "get_catalog_stats",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/stats",
  description:
    "Health numbers of one catalog: items, available, owners, and how many items lack an owner, taxonomy, image, price, url or category; taxonomySource {auto, manual, mapped}; lastWriteAt (the server's write time) with writes in the last hour and day; each feed's last run; open replace sessions. Cached for 60 seconds (computedAt). Read it first when recommendations look thin; list the unmapped items with list_catalog_items taxonomySource `none`, or the categories behind them with get_unmapped_categories.",
  inputSchema: obj({ orgId: S.org, name: { type: "string", description: "Catalog name" } }, [
    "name",
  ]),
  run: (a, c) => mgmt(c, `/catalogs/stats?${orgQuery(orgOf(a, c), { name: String(a.name) })}`),
};
