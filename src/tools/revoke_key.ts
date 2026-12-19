import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: keys. */
export const tool: Tool = {
  name: "revoke_key",
  access: "sensitive",
  preview: (a) => `Revoke key ${String(a.id)}: anything using it stops sending data at once.`,
  description:
    "Revoke a server key immediately. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/keys/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
