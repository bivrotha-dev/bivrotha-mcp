import { groupEdge, storePath, storeQuery } from "./_group.ts";
import { obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: funnel of the store's events. */
export const tool: Tool = {
  name: "store_analytics_funnel",
  op: "GET /v1/groups/{group}/analytics/{kind}",
  access: "read",
  toolset: "analytics",
  group: true,
  groupOnly: true,
  groupScope: "group:analytics",
  description:
    "The conversion of this store's customers through 2 to 5 ordered events (GET /v1/groups/{group}/analytics/funnel). The store is fixed by the token and small counts arrive banded. `filters` are `<dimension>:<op>:<value>` strings, e.g. country:eq:DE. Needs the scope group:analytics.",
  inputSchema: obj(
    {
      steps: {
        type: "array",
        minItems: 2,
        maxItems: 5,
        items: { type: "string" },
        description: "Event names in order",
      },
      from: { type: "string" },
      to: { type: "string" },
      windowSeconds: { type: "integer", minimum: 1 },
      filters: {
        type: "array",
        maxItems: 10,
        items: { type: "string" },
        description: "e.g. country:eq:DE, device:in:ios,android",
      },
    },
    ["steps"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/analytics/funnel") + storeQuery(a, ["steps", "from", "to", "windowSeconds"]),
    ),
};
