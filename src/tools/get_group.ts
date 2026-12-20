import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_group",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups",
  description:
    "Account or group profile (a company, team or household): its traits, aspect traits and members, with member profiles rolled up. " +
    "include picks the sections (comma list of traits, aspects, members, rollup, attributed, profile, and the group's own computed, interests, audiences, predictions, activity; traits alone is the cheap read of a group of any size). " +
    "The roll-up is kept for 15 minutes: rollupStatus is fresh, stale or pending and rollupAsOf says when it was read; rollup: wait computes it inside the call (up to 2,000 members). Page members with cursor.",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      purpose: { type: "string", description: "Roll up only data allowed for this purpose" },
      rollup: {
        type: "string",
        enum: ["self", "descendants", "wait", "descendants,wait"],
        description:
          "self (default) rolls up the group's own members; descendants also those of every group below it, each person once; wait computes a stale or missing roll-up inside the call (groups of up to 2,000 members)",
      },
      after: { type: "string", description: "Member paging cursor from the last page" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      include: { type: "string", description: "Sections to read: traits, aspects, members, rollup, attributed, profile, and parts of the group's own profile: computed, interests, audiences, predictions, activity (comma list; default all but those five)" },
      cursor: { type: "string", description: "nextCursor of the last members page" },
      sort: S.str,
      search: S.str,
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
        include: opt(a, "include"),
        cursor: opt(a, "cursor"),
        sort: opt(a, "sort"),
        search: opt(a, "search"),
      })}`,
    ),
};
