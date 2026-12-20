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
    `Remove the ${a.kind ? String(a.kind) : "every-kind"} relation of ${String(a.a)} and ${String(a.b)}: the two may merge again.`,
  description:
    "Remove the relation of a pair (of one kind, or of every kind without kind), so the two people may merge again. 404 when there is none. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      a: { type: "string", minLength: 1, maxLength: 512 },
      b: { type: "string", minLength: 1, maxLength: 512 },
      kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      confirm: S.confirm,
    },
    ["a", "b"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c), {
        a: str(a, "a"),
        b: str(a, "b"),
        kind: opt(a, "kind"),
      })}`,
      { method: "DELETE" },
    ),
};
