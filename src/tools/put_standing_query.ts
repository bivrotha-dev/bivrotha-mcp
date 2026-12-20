import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "put_standing_query",
  access: "write",
  toolset: "people",
  op: "PUT /catalogs/standing-queries",
  idempotent: true,
  description:
    "Save a search as a standing query of a person (create or replace; their other queries are not touched). New and back-in-stock catalog items that fit every filter start a journey with an entry event item_matched (alerts instant: at most 10 per query per 24 hours) or items_matched_digest (alerts daily), only while the person consents to recommendations or personalization. It needs a query text or at least one filter. A person holds at most 200.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      id: { type: "string", description: "The query's id (1 to 128 characters)" },
      catalog: { type: "string", description: "Default `default`" },
      query: {
        type: "string",
        maxLength: 256,
        description: "Words the item's title, brand and category contain",
      },
      filters: {
        type: "object",
        description:
          "category (the item's category or one below it), brand, size, condition (a text or a list of up to 20), price_min and price_max (with a 3-letter currency), owner, attributes (name -> value)",
        additionalProperties: true,
      },
      alerts: { enum: ["instant", "daily", "never"], description: "Default instant" },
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
      put({
        ...(typeof a.catalog === "string" ? { catalog: a.catalog } : {}),
        ...(typeof a.query === "string" ? { query: a.query } : {}),
        ...(a.filters ? { filters: a.filters } : {}),
        ...(typeof a.alerts === "string" ? { alerts: a.alerts } : {}),
      }),
    ),
};
