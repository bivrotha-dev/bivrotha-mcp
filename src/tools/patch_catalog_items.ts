import { mgmt, obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-24). */
export const tool: Tool = {
  name: "patch_catalog_items",
  access: "write",
  toolset: "catalog",
  op: "PATCH /catalogs/items",
  description:
    "Change fields of 1-1000 existing recommendation catalog items in place. A field you send is set, `null` clears it (not `available`), a field you leave out is kept; `attributes` merge by key (a key with `null` is removed); `taxonomy: null` returns the item to automatic mapping. Never creates an item: unknown ids come back in `notFound`. Use it to change a price or mark an item sold (`available: false`); use upsert_catalog_items to replace whole items. Send `updatedAt` or `version` so an older write is skipped (listed in `skipped`).",
  inputSchema: obj({ catalog: S.str, items: { type: "array", items: { type: "object" } } }, [
    "items",
  ]),
  run: (a, c) =>
    mgmt(c, "/catalogs/items", {
      method: "PATCH",
      body: JSON.stringify({ catalog: a.catalog ?? "default", items: a.items }),
    }),
};
