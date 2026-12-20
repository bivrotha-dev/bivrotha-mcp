import { mgmt, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-24). */
export const tool: Tool = {
  name: "patch_catalog_items",
  access: "write",
  toolset: "catalog",
  op: "PATCH /catalogs/items",
  description:
    'Change fields of 1-1000 existing recommendation catalog items in place. A field you send is set, `null` clears it (not `available`), a field you leave out is kept; the item fields of upsert_catalog_items (`condition`, `size`, `color`, `gender`, ...) are patched the same way; `attributes` merge by key (a key with `null` is removed); `taxonomy: null` returns the item to automatic mapping. Never creates an item: unknown ids come back in `notFound`. Use it to change a price or mark an item sold (`status: "sold"`, optional `soldAt`; also `reserved`, `ended`, or `active` with `stock` to put it back on sale: a sold or ended item stays readable and works as a `similar` anchor until the catalog\'s soldRetentionDays pass, but is never recommended); `groupId` (the product group, another name for `productKey`; `null` clears it) puts an item with the others of its group, so what people did with an item that sold still ranks them; use upsert_catalog_items to replace whole items. Send `updatedAt` or `version` so an older write is skipped (listed in `skipped`).',
  inputSchema: obj({ catalog: S.str, items: { type: "array", items: { type: "object" } } }, [
    "items",
  ]),
  run: (a, c) =>
    mgmt(c, "/catalogs/items", {
      method: "PATCH",
      body: JSON.stringify({ catalog: a.catalog ?? "default", items: a.items }),
    }),
};
