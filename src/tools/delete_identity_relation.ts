import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (MK-110). */
export const tool: Tool = {
  name: "delete_identity_relation",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /identity/relations",
  destructive: true,
  preview: (a) =>
    `Remove the ${a.kind ? String(a.kind) : "every-kind"} relation of ${String(a.subjectA)} and ${String(a.subjectB)}: the two may merge again.`,
  description:
    "Remove the relation of a pair (of one kind, or of every kind without kind), so the two people may merge again. 404 when there is none. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      subjectA: { type: "string", minLength: 1, maxLength: 512 },
      subjectB: { type: "string", minLength: 1, maxLength: 512 },
      kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      confirm: S.confirm,
    },
    ["subjectA", "subjectB"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c), {
        subjectA: str(a, "subjectA"),
        subjectB: str(a, "subjectB"),
        kind: opt(a, "kind"),
      })}`,
      { method: "DELETE" },
    ),
};
