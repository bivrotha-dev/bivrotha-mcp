import { groupEdge, storePath } from "./_group.ts";
import { obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: the store the token is bound to. */
export const tool: Tool = {
  name: "get_store",
  op: "GET /v1/groups/{group}",
  access: "read",
  toolset: "people",
  group: true,
  groupOnly: true,
  groupScope: "group:read",
  description:
    "The store this token is bound to (GET /v1/groups/{group}): its group document as the organisation's policy shows it to a store (the traits it allows, and what the store's own events say: events and people over the last 7 and 30 days). The store is named by the token; there is no argument for it. Needs the scope group:read.",
  inputSchema: obj({}),
  run: (_a, c) => groupEdge(c, storePath(c)),
};
