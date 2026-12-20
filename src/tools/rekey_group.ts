import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "rekey_group",
  access: "sensitive",
  toolset: "people",
  op: "POST /profiles/groups/rekey",
  destructive: true,
  preview: (a) =>
    `Rename group "${String(a.from)}" to "${String(a.to)}"${a.merge ? ", merging into it if it exists" : ""}: traits, members and history move; the old id stays readable.`,
  description:
    "Rename a group id, keeping its traits, members, children and trait history; the old id still reads the group (rekeyedFrom). " +
    "merge: true merges into a group that already has the new id (its traits win per key by observedAt); without it that is 409 group_exists. " +
    "404 group_not_found; 400 kind_mismatch when the new id's kind prefix is not the group's kind. Answers {from, to, members, merged}. " +
    "Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", minLength: 1, maxLength: 256 },
      to: { type: "string", minLength: 1, maxLength: 256 },
      merge: { type: "boolean" },
      confirm: S.confirm,
    },
    ["from", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups/rekey?${orgQuery(orgOf(a, c))}`,
      post({ from: str(a, "from"), to: str(a, "to"), ...(a.merge ? { merge: true } : {}) }),
    ),
};
