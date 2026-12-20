import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (MK-44). */
export const tool: Tool = {
  name: "list_catalog_changes",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/changes",
  description:
    "What the catalog log detected, oldest first: created, price_dropped, price_changed, back_in_stock, sold, ended, reserved, restored, removed, each with the item snapshot, price and previousPrice, and quiet (true when the write's effects were profile_only or none, so no journey enrolled anyone). These are the changes a journey with a `catalog` entry starts from. Page with `after` (the last changeId read); nextAfter is null on the last page. Rows are kept 30 days.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: { type: "string", description: "Only this catalog" },
      kind: {
        type: "string",
        enum: [
          "created",
          "price_dropped",
          "price_changed",
          "back_in_stock",
          "sold",
          "ended",
          "reserved",
          "restored",
          "removed",
        ],
        description: "Only this kind of change",
      },
      after: { type: "integer", minimum: 0, description: "Rows with a changeId above this" },
      limit: { type: "integer", minimum: 1, maximum: 1000, description: "Default 100" },
    },
    [],
  ),
  run: (a, c) => {
    const q: Record<string, string> = {};
    for (const k of ["catalog", "kind", "after", "limit"])
      if (a[k] !== undefined) q[k] = String(a[k]);
    return mgmt(c, `/catalogs/changes?${orgQuery(orgOf(a, c), q)}`);
  },
};
