import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40). */
export const tool: Tool = {
  name: "delete_pull_source",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /sources/pulls/{id}",
  destructive: true,
  preview: (a) => `Delete pull source ${String(a.id)} and its run history; events it queued stay.`,
  description:
    "Delete a pull source and its run history (DELETE /sources/pulls/{id}). Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/sources/pulls/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
