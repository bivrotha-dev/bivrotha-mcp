import { groupEdge, storePath, storeQuery } from "./_group.ts";
import { obj, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: series of the store's events. */
export const tool: Tool = {
  name: "store_analytics_series",
  op: "GET /v1/groups/{group}/analytics/{kind}",
  access: "read",
  toolset: "analytics",
  group: true,
  groupOnly: true,
  groupScope: "group:analytics",
  description:
    "The count and unique people of one event per hour or day for this store (GET /v1/groups/{group}/analytics/series). The store is fixed by the token and small counts arrive banded. `filters` are `<dimension>:<op>:<value>` strings, e.g. country:eq:DE. Needs the scope group:analytics.",
  inputSchema: obj(
    {
      event: S.str,
      grain: { type: "string", enum: ["hour", "day"] },
      from: { type: "string", description: "YYYY-MM-DD or an ISO date-time; default 7 days ago" },
      to: { type: "string" },
      filters: {
        type: "array",
        maxItems: 10,
        items: { type: "string" },
        description: "e.g. country:eq:DE, device:in:ios,android",
      },
    },
    ["event"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/analytics/series") + storeQuery(a, ["event", "grain", "from", "to"]),
    ),
};
