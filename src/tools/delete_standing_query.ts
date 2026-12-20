import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "delete_standing_query",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /catalogs/standing-queries",
  description:
    "Remove one standing query of a person and the matches it had not yet sent; it stops counting as an interest at once. 404 when the person has no query with this id.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      id: { type: "string", description: "The query's id" },
      propertyId: S.property,
    },
    ["subject", "id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/standing-queries?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        id: str(a, "id"),
        property: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
      { method: "DELETE" },
    ),
};
