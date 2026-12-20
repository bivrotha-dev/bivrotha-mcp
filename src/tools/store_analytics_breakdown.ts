import { groupEdge, storePath, storeQuery } from "./_group.ts";
import { obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: breakdown of the store's events. */
export const tool: Tool = {
  name: "store_analytics_breakdown",
  op: "GET /v1/groups/{group}/analytics/{kind}",
  access: "read",
  toolset: "analytics",
  group: true,
  groupOnly: true,
  groupScope: "group:analytics",
  description:
    "One measure of this store's events split by a dimension (GET /v1/groups/{group}/analytics/breakdown). The store is fixed by the token and small counts arrive banded. `filters` are `<dimension>:<op>:<value>` strings, e.g. country:eq:DE. Needs the scope group:analytics.",
  inputSchema: obj(
    {
      by: {
        type: "string",
        description:
          "A dimension: country, device, source, utm_*, referrer, currency, event, or an attribute the organisation allowed",
      },
      event: { type: "string" },
      measure: { type: "string", enum: ["count", "uniques", "sessions"] },
      from: { type: "string" },
      to: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      filters: {
        type: "array",
        maxItems: 10,
        items: { type: "string" },
        description: "e.g. country:eq:DE, device:in:ios,android",
      },
    },
    ["by"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/analytics/breakdown") +
        storeQuery(a, ["by", "event", "measure", "from", "to", "limit"]),
    ),
};
