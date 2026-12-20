import { groupEdge, storePath } from "./_group.ts";
import { enc, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: whether one customer is in one of the store's audiences. */
export const tool: Tool = {
  name: "store_audience_membership",
  op: "GET /v1/groups/{group}/audiences/{id}/membership/{subject}",
  access: "read",
  toolset: "audiences",
  group: true,
  groupOnly: true,
  groupScope: "group:audiences",
  description:
    "Whether one customer is in one of this store's audiences (GET /v1/groups/{group}/audiences/{id}/membership/{subject}). Needs the scope group:audiences.",
  inputSchema: obj({ audienceId: S.str, subject: S.str }, ["audienceId", "subject"]),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, `/audiences/${enc(str(a, "audienceId"))}/membership/${enc(str(a, "subject"))}`),
    ),
};
