import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (sensitive: moving a selector moves the access of every grant limited to the group). */
export const tool: Tool = {
  name: "property_group_update",
  access: "sensitive",
  toolset: "config",
  op: "PATCH /property-groups/{id}",
  preview: (a) =>
    `Change property group ${String(a.id)}: members and every grant limited to it follow the new selector at once.`,
  description:
    "Rename a property group, change its selector or its isolateProfiles (PATCH /property-groups/{id}). " +
    "Members, and the access of every member, invitation or service account limited to the group, follow the " +
    "selector at once. A change that moves a property that already holds events into another identity space is " +
    "refused with 409 group_has_profiles. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      name: S.str,
      selector: S.str,
      isolateProfiles: { type: "boolean" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/property-groups/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json({
        ...(a.name !== undefined ? { name: a.name } : {}),
        ...(a.selector !== undefined ? { selector: a.selector } : {}),
        ...(a.isolateProfiles !== undefined ? { isolateProfiles: a.isolateProfiles } : {}),
      }),
    }),
};
