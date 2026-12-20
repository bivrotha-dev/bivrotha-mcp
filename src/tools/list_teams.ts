import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: teams (OP-27). */
export const tool: Tool = {
  name: "list_teams",
  access: "read",
  toolset: "keys",
  op: "GET /teams",
  description:
    "Teams of the organisation (GET /teams): name, source (manual, or scim for a group the identity " +
    "provider pushes), description and the counts of members and grants. A team's people hold the " +
    "roles it grants (a role, optionally for one property and environment) from their next request. " +
    "A resource's owner team is its `owner-team` label; get_labels shows it as ownerTeam.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/teams?${orgQuery(orgOf(a, c))}`),
};
