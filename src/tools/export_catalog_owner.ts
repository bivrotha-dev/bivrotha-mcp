import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-39). */
export const tool: Tool = {
  name: "export_catalog_owner",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/owners/export",
  description:
    "Export everything stored under a catalog owner id (a marketplace seller): its stored items with every field and their signals (popularity, coViewed, coBought), paged by catalog and id " +
    "({owner, items, nextCursor}; pass nextCursor as cursor for the next page). The access counterpart of erase_catalog_owner.",
  inputSchema: obj(
    {
      orgId: S.org,
      owner: { ...S.str, description: "The catalog owner id" },
      cursor: S.str,
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    },
    ["owner"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/owners/export?${orgQuery(orgOf(a, c), {
        owner: str(a, "owner"),
        ...(a.cursor !== undefined ? { cursor: str(a, "cursor") } : {}),
        ...(a.limit !== undefined ? { limit: String(a.limit) } : {}),
      })}`,
    ),
};
