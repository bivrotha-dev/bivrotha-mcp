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
    "Upsert 1-1000 items into a recommendation catalog. Items not sent are kept. Each item sent REPLACES the stored one: fields you omit are cleared (use patch_catalog_items to change a few fields). The exception is `listedAt` (when the item was first offered; newest and new_for_you rank on it; `createdAt` is its alias on write): leaving it out never moves it. An item takes these fields besides the usual ones: `description`, `condition` (new, new_with_tags, new_without_tags, like_new, very_good, good, fair, poor, for_parts, refurbished), `conditionNote`, `size`, `sizeSystem` (US, EU, UK, INT, ...), `color` and `material` (a list of up to 32 values, or one string), `department` and `gender` (women, men, unisex, girls, boys, kids, baby), `groupId` (the variation group: a recommend answer holds one member per group, the one in the person's stated size), `images` (up to 10 URLs, the first is `image`) with `imageWidth` and `imageHeight` of the primary image, `availableFrom` and `availableUntil` (RFC 3339: the item is recommended only inside the window; `ending_soon` ranks by the end) and `translations` (per BCP 47 tag `{title, url, image}`, shown when a recommend request's `locale` matches); a key that is not an item field is a 400 `unknown_field` (put your own data under `attributes`, whose values may be a list of up to 32 strings). Send `updatedAt` (RFC 3339) or `version` so an older write is skipped (listed in `skipped`). An item may carry `vector` (an array of numbers) once the catalog declares a vector space; `vector: null` removes it. `vectors` {space: [numbers] | null} sets the item's vectors in the catalog's declared client spaces (exactly the space's dimension; null removes one); a computed space is filled by Bivrotha from the item's words. In a catalog of kind `actions` (`kind: \"actions\"` on the first write, never changed after; at most 100 actions) an item also takes `eligibleWhen` (an audience-definition node), `doneWhen` ({event, where?}, {milestone} or a node) and `goal` (an event name); strategy `next_best` ranks them. Send 200 items per call when they carry vectors (a body over 8 MB is a 413).",
  inputSchema: obj(
    {
      catalog: S.str,
      kind: { type: "string", enum: ["items", "actions"] },
      items: { type: "array", items: { type: "object" } },
    },
    ["items"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/catalogs/items",
      put({ catalog: a.catalog ?? "default", kind: a.kind, mode: "upsert", items: a.items }),
    ),
};
