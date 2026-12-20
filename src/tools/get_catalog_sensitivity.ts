import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: catalog. */
export const tool: Tool = {
  name: "get_catalog_sensitivity",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/sensitivity",
  description:
    "How many items of a catalog hold a sensitive term (GET /catalogs/sensitivity): items, sensitive and the count by category.",
  inputSchema: obj(
    {
      orgId: S.org,
      catalog: S.str,
    },
    ["catalog"],
  ),
  run: (a, c) =>
    mgmt(c, `/catalogs/sensitivity?${orgQuery(orgOf(a, c), { catalog: str(a, "catalog") })}`),
};
