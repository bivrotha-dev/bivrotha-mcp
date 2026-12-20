import { mgmt, obj, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (REC-3). */
export const tool: Tool = {
  name: "upsert_catalog_items",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/items",
  idempotent: true,
  description:
    "Upsert 1-1000 items into a recommendation catalog. Items not sent are kept. Each item sent REPLACES the stored one: fields you omit are cleared (use patch_catalog_items to change a few fields). The exception is `listedAt` (when the item was first offered; newest and new_for_you rank on it; `createdAt` is its alias on write): leaving it out never moves it. An item takes these fields besides the usual ones: `description`, `condition` (new, new_with_tags, new_without_tags, like_new, very_good, good, fair, poor, for_parts, refurbished), `conditionNote`, `size`, `sizeSystem` (US, EU, UK, INT, ...), `color` and `material` (a list of up to 32 values, or one string), `department` and `gender` (women, men, unisex, girls, boys, kids, baby), `groupId` (the product group, another name for `productKey`: items of one group carry each other's co-views, co-purchases and next purchases, so an item that sold still ranks the items of its group that are for sale; the same value in both fields is fine, two different values are a 400); a key that is not an item field is a 400 `unknown_field` (put your own data under `attributes`, whose values may be a list of up to 32 strings). Send `updatedAt` (RFC 3339) or `version` so an older write is skipped (listed in `skipped`). An item may carry `vector` (an array of numbers) once the catalog declares a vector space; `vector: null` removes it.",
  inputSchema: obj({ catalog: S.str, items: { type: "array", items: { type: "object" } } }, [
    "items",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      "/catalogs/items",
      put({ catalog: a.catalog ?? "default", mode: "upsert", items: a.items }),
    ),
};
