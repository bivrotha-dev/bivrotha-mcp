import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "delete_custom_aspect",
  access: "sensitive",
  toolset: "events",
  destructive: true,
  op: "DELETE /aspects/custom/{key}",
  preview: (a) =>
    `Delete the org's own aspect ${String(a.key)}: it stops being mapped (no consent check, decay or relations) ` +
    "and values already stored stay on profiles as plain traits.",
  description:
    "Delete an aspect this org defined for itself (DELETE /aspects/custom/{key}). Needs confirm: true.",
  inputSchema: obj({ orgId: S.org, key: S.str, confirm: S.confirm }, ["key"]),
  run: (a, c) =>
    mgmt(c, `/aspects/custom/${enc(str(a, "key"))}?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
