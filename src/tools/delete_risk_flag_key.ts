import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-102). */
export const tool: Tool = {
  name: "delete_risk_flag_key",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /profiles/flag-keys",
  destructive: true,
  preview: (a) =>
    `Remove the setting of risk flag key "${String(a.key)}": the key is inert again; entries on profiles stay.`,
  description:
    "Remove a risk flag key's setting (MK-102): the key is inert until corroborated again. Entries already on profiles stay. 404 when the key was never listed. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, key: S.str, confirm: S.confirm }, ["key"]),
  run: (a, c) =>
    mgmt(c, `/profiles/flag-keys?${orgQuery(orgOf(a, c), { key: str(a, "key") })}`, {
      method: "DELETE",
    }),
};
