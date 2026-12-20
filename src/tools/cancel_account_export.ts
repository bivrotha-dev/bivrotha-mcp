import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (IN-61). */
export const tool: Tool = {
  name: "cancel_account_export",
  access: "write",
  toolset: "config",
  op: "DELETE /account/exports/{id}",
  description:
    "Cancel a queued or running account export, or stop an export schedule " +
    "(DELETE /account/exports/{id}). Parts already written stay where they are.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/account/exports/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
