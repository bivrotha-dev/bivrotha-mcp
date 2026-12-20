import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "log_drain_delete",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /log-drains/{id}",
  preview: (a) =>
    `Delete log drain ${String(a.id)}: it stops shipping; what it sent stays where it went.`,
  description:
    "Delete a log drain (DELETE /log-drains/{id}). Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/log-drains/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
