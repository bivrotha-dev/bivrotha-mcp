import { groupEdge } from "./_group.ts";
import { obj, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: rank this store's own items for a customer. */
export const tool: Tool = {
  name: "recommend_in_store",
  op: "POST /v1/recommend",
  access: "read",
  toolset: "audiences",
  group: true,
  groupOnly: true,
  groupScope: "group:recommend",
  description:
    "Rank this store's own items for a customer (POST /v1/recommend with the store token): the edge limits the candidates to items the store owns, whatever the request says. Name a strategy (for_you, similar, bought_together, trending, newest, popular, ...); `itemId` anchors similar and bought_together. Returns items with reason codes. Needs the scope group:recommend.",
  inputSchema: obj({
    subject: {
      type: "string",
      description: "The id sent as the event subject; omit for non-personal results",
    },
    strategy: S.str,
    itemId: { type: "string" },
    limit: { type: "integer", minimum: 1, maximum: 100 },
  }),
  run: (a, c) =>
    groupEdge(
      c,
      "/v1/recommend",
      post({
        ...(typeof a.subject === "string" ? { subject: a.subject } : {}),
        ...(typeof a.strategy === "string" ? { strategy: a.strategy } : {}),
        ...(typeof a.itemId === "string" ? { itemId: a.itemId } : {}),
        ...(typeof a.limit === "number" ? { limit: a.limit } : {}),
      }),
    ),
};
