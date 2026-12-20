import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "rekey_identity",
  access: "write",
  toolset: "people",
  op: "POST /identity/rekey",
  // A dry run changes nothing; a real one moves a profile to another account id (or merges two).
  // (a call without both ids is refused by run, not put to the user)
  sensitiveWhen: (a) => a.dryRun !== true && typeof a.from === "string" && typeof a.to === "string",
  preview: (a) =>
    `${a.merge === true ? "Merge" : "Change"} account ${String(a.from)} ${a.merge === true ? "into" : "to"} ` +
    `${String(a.to)}: the profile, its preferences, groups and consent state follow the new id ` +
    "and the old id keeps reaching it.",
  description:
    "Change an account id, or merge two accounts (POST /identity/rekey, EV-81). from and to are account:<id> subjects. The profile keeps its history under the new id and the old id stays a retired id that still reaches it. A new id that belongs to another profile is a 409 target_exists unless merge is true, which merges the two profiles (unmerge_identities reverses it with the mergeId). dryRun true answers what would move and changes nothing; a real run needs the user's confirmation (confirm: true, then the confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", description: "The account id to replace, as account:<id>" },
      to: { type: "string", description: "The account id that replaces it, as account:<id>" },
      merge: { type: "boolean", description: "Merge when to belongs to another profile" },
      dryRun: { type: "boolean", description: "true: report what would move, change nothing" },
      note: { type: "string", maxLength: 500, description: "Why; kept in the audit log" },
      confirm: S.confirm,
    },
    ["from", "to"],
  ),
  run: (a, c) => {
    const note = opt(a, "note");
    return mgmt(
      c,
      `/identity/rekey?${orgQuery(orgOf(a, c))}`,
      post({
        from: str(a, "from"),
        to: str(a, "to"),
        ...(a.merge === true ? { merge: true } : {}),
        ...(a.dryRun === true ? { dryRun: true } : {}),
        ...(note ? { note } : {}),
      }),
    );
  },
};
