import { mgmt, obj, put, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: recommendation catalog items (REC-3). */
export const tool: Tool = {
  name: "upsert_catalog_items",
  access: "write",
  description: "Upsert 1-1000 items into a recommendation catalog. Items not sent are kept.",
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
