import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "revoke_key",
  access: "sensitive",
  toolset: "keys",
  op: "DELETE /keys/{id}",
  destructive: true,
  preview: (a) => `Revoke key ${String(a.id)}: anything using it stops sending data at once.`,
  description:
    "Revoke a server key immediately. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/keys/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
