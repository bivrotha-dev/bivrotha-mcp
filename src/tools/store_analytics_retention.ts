import { groupEdge, storePath, storeQuery } from "./_group.ts";
import { obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: retention of the store's events. */
export const tool: Tool = {
  name: "store_analytics_retention",
  op: "GET /v1/groups/{group}/analytics/{kind}",
  access: "read",
  toolset: "analytics",
  group: true,
  groupOnly: true,
  groupScope: "group:analytics",
  description:
    "Cohorts of this store's customers by first day and how many came back on later days (GET /v1/groups/{group}/analytics/retention). The store is fixed by the token and small counts arrive banded. `filters` are `<dimension>:<op>:<value>` strings, e.g. country:eq:DE. Needs the scope group:analytics.",
  inputSchema: obj(
    {
      from: { type: "string", description: "YYYY-MM-DD, the first cohort day" },
      cohorts: { type: "integer", minimum: 1 },
      offsets: { type: "integer", minimum: 1 },
      filters: {
        type: "array",
        maxItems: 10,
        items: { type: "string" },
        description: "e.g. country:eq:DE, device:in:ios,android",
      },
    },
    ["from"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/analytics/retention") + storeQuery(a, ["from", "cohorts", "offsets"]),
    ),
};
