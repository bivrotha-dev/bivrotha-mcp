import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "clear_profile_state_rules",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /profiles/state-rules",
  preview: (a) =>
    `drop the intent and lifecycle rules of ${a.property ? `property ${String(a.property)}` : "the org"}; the next level up (the org's, then the defaults) applies again`,
  description:
    "Drop the rules behind a profile's intent and lifecycle for the org, or for `property` " +
    "(DELETE /profiles/state-rules). What applies then is the next level up: the org's rules, " +
    "then the published defaults. Answers the rules now in force and `deleted`.",
  inputSchema: obj({ orgId: S.org, property: S.property }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/state-rules?${orgQuery(orgOf(a, c), { property: opt(a, "property") })}`,
      { method: "DELETE" },
    ),
};
