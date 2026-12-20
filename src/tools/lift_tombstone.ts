import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: consent and erasure (docs/consent/revoke.md, Tombstones). */
export const tool: Tool = {
  name: "lift_tombstone",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /consent/tombstones",
  preview: (a) =>
    `Lift the tombstone of subject "${String(a.subject)}" (reason: ${String(a.reason)}): its events are accepted again and it can have a profile.`,
  description:
    "Lift an erased subject's tombstone so its events are accepted again (under their consent). " +
    "What was erased is not restored. reason (3 to 500 characters) is kept in the audit log. " +
    "404 not_tombstoned when the subject has none. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      reason: { type: "string", minLength: 3, maxLength: 500 },
      confirm: S.confirm,
    },
    ["subject", "reason"],
  ),
  run: (a, c) =>
    mgmt(c, `/consent/tombstones?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`, {
      method: "DELETE",
      ...json({ reason: str(a, "reason") }),
    }),
};
