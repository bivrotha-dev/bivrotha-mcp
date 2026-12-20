import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "list_groups",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups/list",
  description:
    "List the org's group profiles (accounts, teams, households, stores) by id with kind and member count. " +
    "Groups come from put_group or from `group` events. Filter by kind, by parent group, by a trait value " +
    '(traits: {plan: "pro"}, at most 3), or by member (a person\'s id in any form): each row then carries that ' +
    "person's role and since. Page with cursor = nextCursor.",
  inputSchema: obj({
    orgId: S.org,
    after: { type: "string", description: "next from the last page (legacy; prefer cursor)" },
    cursor: { type: "string", description: "nextCursor from the last page, with the same sort" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    sort: {
      type: "string",
      description: "groupId (default), kind, updatedAt or members; - for descending",
    },
    search: { type: "string", description: "Substring of the group id or kind" },
    kind: {
      type: "string",
      description: "Only groups of this kind; a comma list means any of them",
    },
    parent: {
      type: "string",
      description: "Only the groups directly under this group (its exact group id)",
    },
    member: {
      type: "string",
      description:
        "Only the groups this person is in (anonymous id, account:<id>, email:<address>, ext:<namespace>:<id>)",
    },
    role: { type: "string", description: "With member: only memberships in this role" },
    traits: {
      type: "object",
      additionalProperties: { type: ["string", "number", "boolean"] },
      description:
        'Group traits that must equal these values, e.g. {plan: "pro"}; at most 3. A comma list in a string means any of them.',
    },
  }),
  run: (a, c) => {
    const traits =
      a.traits && typeof a.traits === "object" && !Array.isArray(a.traits)
        ? Object.entries(a.traits as Record<string, unknown>)
        : [];
    if (traits.length > 3) throw new Error("traits: at most 3 filters per call");
    return mgmt(
      c,
      `/profiles/groups/list?${orgQuery(orgOf(a, c), {
        after: opt(a, "after"),
        cursor: opt(a, "cursor"),
        limit: num(a, "limit"),
        sort: opt(a, "sort"),
        search: opt(a, "search"),
        kind: opt(a, "kind"),
        parent: opt(a, "parent"),
        member: opt(a, "member"),
        role: opt(a, "role"),
        ...Object.fromEntries(traits.map(([k, v]) => [`filter[trait.${k}]`, String(v)])),
      })}`,
    );
  },
};
