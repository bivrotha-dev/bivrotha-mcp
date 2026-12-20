import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "delete_group",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /profiles/groups",
  destructive: true,
  preview: (a) => `Delete group "${String(a.group)}" and its memberships (member profiles stay).`,
  description:
    "Delete a group profile and its member list; member profiles are kept. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, group: S.str, confirm: S.confirm }, ["group"]),
  run: (a, c) =>
    mgmt(c, `/profiles/groups?${orgQuery(orgOf(a, c), { group: str(a, "group") })}`, {
      method: "DELETE",
    }),
};
