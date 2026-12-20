import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: recommendation catalog items (MK-40). */
export const tool: Tool = {
  name: "clear_catalog_vectors",
  access: "sensitive",
  toolset: "catalog",
  op: "DELETE /catalogs/vectors",
  destructive: true,
  preview: (a) =>
    `Remove every item vector of catalog ${String(a.name)}: similar and for_you fall back to catalog fields until the vectors are sent again. The items stay.`,
  description:
    "Remove all item vectors of a catalog (the items stay) so its vector declaration can change. Needs confirm: true.",
  inputSchema: obj({ orgId: S.org, name: S.str, confirm: S.confirm }, ["name"]),
  run: (a, c) =>
    mgmt(c, `/catalogs/vectors?${orgQuery(orgOf(a, c), { name: str(a, "name") })}`, {
      method: "DELETE",
    }),
};
