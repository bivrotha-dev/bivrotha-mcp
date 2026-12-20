import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "flag_history",
  access: "read",
  toolset: "analytics",
  op: "GET /flags/{key}/history",
  description:
    "Who changed a flag and what changed, newest first (GET /flags/{key}/history): every save, kill, copy, delete and automatic rollout step, each with the time, the actor, the reason of a kill and the fields it changed as {field, from, to}. Pass the nextCursor of an answer as cursor for the next page. For the full value of one version use list_versions.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: S.str,
      limit: { type: "integer", minimum: 1, maximum: 200 },
      cursor: S.str,
    },
    ["propertyId", "key"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/flags/${enc(str(a, "key"))}/history?${orgQuery(orgOf(a, c), {
        propertyId: str(a, "propertyId"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
