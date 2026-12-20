import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties. */
export const tool: Tool = {
  name: "property_group_delete",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /property-groups/{id}",
  preview: (a) =>
    `Delete property group ${String(a.id)}: memberships and invitations limited to it are removed too.`,
  description:
    "Delete a property group (DELETE /property-groups/{id}). Memberships and pending invitations limited to the " +
    "group are removed with it, so no grant is left that matches nothing. Refused with 409 group_has_profiles when " +
    "the group isolates profiles and a member holds events. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/property-groups/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
