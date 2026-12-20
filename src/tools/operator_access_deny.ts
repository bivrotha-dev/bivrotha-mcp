import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security (CS-77). */
export const tool: Tool = {
  name: "operator_access_deny",
  access: "sensitive",
  toolset: "config",
  op: "POST /operator-access/{id}/deny",
  preview: (a) => `Deny staff access ${String(a.id)}: the operator's session ends.`,
  description:
    "Deny a pending request by Bivrotha staff for access to the org (owners). Find the id with operator_access_list. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/operator-access/${enc(str(a, "id"))}/deny?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    }),
};
