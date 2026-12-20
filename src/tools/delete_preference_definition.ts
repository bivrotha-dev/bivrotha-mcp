import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-118). */
export const tool: Tool = {
  name: "delete_preference_definition",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /preferences/definitions",
  destructive: true,
  preview: (a) =>
    `Delete the custom preference key "${String(a.key)}" and its definition; stored values are no longer read as that key.`,
  description:
    "Remove a custom preference key (DELETE /preferences/definitions?key). A standard key cannot be removed. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      key: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      confirm: S.confirm,
    },
    ["key"],
  ),
  run: (a, c) =>
    mgmt(c, `/preferences/definitions?${orgQuery(orgOf(a, c), { key: str(a, "key") })}`, {
      method: "DELETE",
    }),
};
