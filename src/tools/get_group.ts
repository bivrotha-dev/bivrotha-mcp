import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_group",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups",
  description:
    "Account or group profile (a company, team or household): its traits and members, with member profiles rolled up.",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      purpose: { type: "string", description: "Roll up only data allowed for this purpose" },
      rollup: {
        type: "string",
        enum: ["self", "descendants"],
        description:
          "self (default) rolls up the group's own members; descendants also those of every group below it, each person once",
      },
      after: { type: "string", description: "Member paging cursor from the last page" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
    },
    ["group"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups?${orgQuery(orgOf(a, c), {
        group: str(a, "group"),
        purpose: opt(a, "purpose"),
        rollup: opt(a, "rollup"),
        after: opt(a, "after"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
