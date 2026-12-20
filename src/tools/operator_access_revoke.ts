import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security (CS-77). */
export const tool: Tool = {
  name: "operator_access_revoke",
  access: "sensitive",
  toolset: "config",
  op: "POST /operator-access/{id}/revoke",
  preview: (a) => `Revoke staff access ${String(a.id)}: the operator's next call is refused.`,
  description:
    "Revoke an active grant of Bivrotha staff access to the org at once (owners). Find the id with operator_access_list. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/operator-access/${enc(str(a, "id"))}/revoke?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    }),
};
