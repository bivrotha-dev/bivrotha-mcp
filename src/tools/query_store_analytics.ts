import { groupEdge, storePath } from "./_group.ts";
import { obj, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: one measure over the store's events. */
export const tool: Tool = {
  name: "query_store_analytics",
  op: "POST /v1/groups/{group}/analytics/query",
  access: "read",
  toolset: "analytics",
  group: true,
  groupOnly: true,
  groupScope: "group:analytics",
  description:
    "One measure over this store's events, grouped and filtered (POST /v1/groups/{group}/analytics/query; range at most 92 days). The store and its property are fixed by the token, dimensions are held to the ones the organisation allowed, and a count under the organisation's minimum arrives banded (value null, band \"<N\"). An answer about too few people is insufficientData. `metric` is count (default), uniques or sessions. Needs the scope group:analytics.",
  inputSchema: obj(
    {
      metric: {
        type: "string",
        enum: ["count", "uniques", "sessions"],
        description: "What to count (default count)",
      },
      event: { type: "string", description: "An event name; omit for every event" },
      from: S.str,
      to: S.str,
      groupBy: {
        type: "array",
        items: { type: "string" },
        maxItems: 3,
        description:
          "Dimensions: day, country, device, source, utm_*, referrer, currency, event, or an attribute the organisation allowed",
      },
      filters: {
        type: "array",
        maxItems: 10,
        items: {
          type: "object",
          properties: { dim: { type: "string" }, op: { type: "string" }, value: {} },
          required: ["dim", "op"],
        },
      },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    },
    ["from", "to"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, "/analytics/query"),
      post({
        kind: "events",
        from: a.from,
        to: a.to,
        measure: typeof a.metric === "string" ? a.metric : "count",
        ...(a.event ? { event: a.event } : {}),
        ...(a.groupBy ? { groupBy: a.groupBy } : {}),
        ...(a.filters ? { filters: a.filters } : {}),
        ...(typeof a.limit === "number" ? { limit: a.limit } : {}),
      }),
    ),
};
