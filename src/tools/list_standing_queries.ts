import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "list_standing_queries",
  access: "read",
  toolset: "people",
  op: "GET /catalogs/standing-queries",
  description:
    "A person's standing queries (saved searches) that alert them to new and back-in-stock catalog items, oldest first, each with its filters, alerts mode and when an item last matched. Pass id to read one.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      id: { type: "string", description: "One standing query's id (1 to 128 characters)" },
      propertyId: S.property,
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs/standing-queries?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        id: typeof a.id === "string" ? a.id : undefined,
        property: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
    ),
};
