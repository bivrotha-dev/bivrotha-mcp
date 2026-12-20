import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security. */
export const tool: Tool = {
  name: "list_member_tokens",
  access: "read",
  toolset: "keys",
  op: "GET /users/{id}/tokens",
  description:
    "A member's live tokens that can act in this org (GET /users/{id}/tokens): name, scopes, " +
    "read-only, agent label, expiry, and when and from where each was last used. Never the " +
    "token itself. Needs members.manage; 404 when the user is not a member. To end one, the " +
    "CLI has `bivrotha users revoke-token`.",
  inputSchema: obj({ orgId: S.org, userId: S.uuid }, ["userId"]),
  run: (a, c) =>
    mgmt(c, `/users/${encodeURIComponent(str(a, "userId"))}/tokens?${orgQuery(orgOf(a, c))}`),
};
