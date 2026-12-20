import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (OP-73). */
export const tool: Tool = {
  name: "cancel_account_import",
  access: "write",
  toolset: "config",
  op: "DELETE /account/imports/{id}",
  description:
    "Cancel a queued or running account import (DELETE /account/imports/{id}). The load is one " +
    "transaction, so nothing it loaded stays and the organisation is empty again.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/account/imports/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
