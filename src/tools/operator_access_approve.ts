import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security (CS-77). */
export const tool: Tool = {
  name: "operator_access_approve",
  access: "sensitive",
  toolset: "config",
  op: "POST /operator-access/{id}/approve",
  preview: (a) =>
    `Approve staff access ${String(a.id)}: a Bivrotha operator can read your org's data, and change it under a write grant, until the grant ends.`,
  description:
    "Approve a pending request by Bivrotha staff for access to the org (owners). The operator can read the org's data, and change it under a write grant, until the grant ends. Find the id with operator_access_list. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/operator-access/${enc(str(a, "id"))}/approve?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    }),
};
