import { groupEdge, storePath } from "./_group.ts";
import { obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: the audiences the store owns. */
export const tool: Tool = {
  name: "list_store_audiences",
  op: "GET /v1/groups/{group}/audiences",
  access: "read",
  toolset: "audiences",
  group: true,
  groupOnly: true,
  groupScope: "group:audiences",
  description:
    "The audiences this store owns (GET /v1/groups/{group}/audiences), with sizes banded under the organisation's minimum count. Needs the scope group:audiences.",
  inputSchema: obj({}),
  run: (_a, c) => groupEdge(c, storePath(c, "/audiences")),
};
