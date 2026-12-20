import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "group_trait_history",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups/history",
  description:
    "What was written to a group's traits, newest first: key, value (null when removed), observedAt, source and writtenAt. " +
    "key narrows it to one trait; page with cursor (nextCursor). An id the group was renamed from reads the group's history.",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      key: S.str,
      limit: { type: "integer", minimum: 1, maximum: 200 },
      cursor: S.str,
    },
    ["group"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups/history?${orgQuery(orgOf(a, c), {
        group: str(a, "group"),
        key: opt(a, "key"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
