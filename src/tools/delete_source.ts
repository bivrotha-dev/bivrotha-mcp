import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "delete_source",
  access: "sensitive",
  toolset: "events",
  op: "DELETE /sources/{id}",
  destructive: true,
  preview: (a) =>
    `Delete source ${String(a.id)}: every key it has stops working at once and its clients stop sending data.`,
  description:
    "Delete a source and revoke its keys immediately. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/sources/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
