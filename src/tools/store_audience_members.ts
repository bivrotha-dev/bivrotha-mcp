import { groupEdge, storePath } from "./_group.ts";
import { enc, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: the people in one of the store's audiences. */
export const tool: Tool = {
  name: "store_audience_members",
  op: "GET /v1/groups/{group}/audiences/{id}/members",
  access: "read",
  toolset: "audiences",
  group: true,
  groupOnly: true,
  groupScope: "group:audiences",
  description:
    "The members of one of this store's audiences (GET /v1/groups/{group}/audiences/{id}/members), a page at a time: pass the cursor of the last page. Needs the scope group:audiences.",
  inputSchema: obj(
    {
      audienceId: S.str,
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      cursor: { type: "string", description: "nextCursor of the last page" },
    },
    ["audienceId"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams();
    if (typeof a.limit === "number") q.set("limit", String(a.limit));
    if (typeof a.cursor === "string") q.set("cursor", a.cursor);
    return groupEdge(
      c,
      storePath(c, `/audiences/${enc(str(a, "audienceId"))}/members`) + (q.size ? `?${q}` : ""),
    );
  },
};
