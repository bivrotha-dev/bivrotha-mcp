import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const VERBS = ["approve", "deny", "revoke"];

/** Group: security. */
export const tool: Tool = {
  name: "operator_access_decide",
  access: "sensitive",
  toolset: "config",
  op: "POST /operator-access/{id}/approve",
  preview: (a) =>
    a.decision === "approve"
      ? `Approve staff access ${String(a.id)}: a Bivrotha operator can read your org's data, and change it under a write grant, until the grant ends.`
      : a.decision === "deny"
        ? `Deny staff access ${String(a.id)}: the operator's session ends.`
        : `Revoke staff access ${String(a.id)}: the operator's next call is refused.`,
  description:
    "Decide a request by Bivrotha staff for access to the org (owners): approve or deny a pending one, or revoke an " +
    "active grant at once. Find the id with operator_access_list. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      decision: { type: "string", enum: VERBS },
      confirm: S.confirm,
    },
    ["id", "decision"],
  ),
  run: (a, c) => {
    const decision = str(a, "decision");
    if (!VERBS.includes(decision)) throw new Error(`decision must be one of ${VERBS.join(", ")}`);
    return mgmt(c, `/operator-access/${enc(str(a, "id"))}/${decision}?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    });
  },
};
