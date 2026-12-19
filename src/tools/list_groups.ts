import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "list_groups",
  access: "read",
  description:
    "List the org's group profiles (accounts, teams, households) by id with kind and member count. Groups come from put_group or from `group` events. Page with after = next.",
  inputSchema: obj({
    orgId: S.org,
    after: { type: "string", description: "next from the last page" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups/list?${orgQuery(orgOf(a, c), {
        after: opt(a, "after"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
