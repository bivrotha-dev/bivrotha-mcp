import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (sensitive: a group can scope grants and, when it isolates profiles, split identity). */
export const tool: Tool = {
  name: "property_group_create",
  access: "sensitive",
  toolset: "config",
  op: "POST /property-groups",
  preview: (a) =>
    `Create property group "${String(a.name)}" for properties matching ${String(a.selector)}${a.isolateProfiles ? ", isolating their profiles from other groups" : ""}.`,
  description:
    "Create a property group (POST /property-groups): a named label selector over the org's properties. " +
    "selector uses `key=value`, `key!=value`, `key`, `!key`, comma for and. isolateProfiles true makes its " +
    "properties one identity space: the same account id or email on a property of another group is a different " +
    "profile, and network linking is off for them. Refused with 409 group_has_profiles while a member property " +
    "already holds events. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      selector: S.str,
      isolateProfiles: { type: "boolean" },
      confirm: S.confirm,
    },
    ["name", "selector"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/property-groups?${orgQuery(orgOf(a, c))}`,
      post({
        name: a.name,
        selector: a.selector,
        ...(a.isolateProfiles !== undefined ? { isolateProfiles: a.isolateProfiles } : {}),
      }),
    ),
};
