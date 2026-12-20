import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "explain_audience_membership",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/{id}/members/{subject}",
  description:
    "Why one person is in or out of an audience: whether they are a member, whether the rules match them now, a dwell time or exit grace pending, and every rule with the person's own value and whether it passed. Works for a non-member. Each call is audited.",
  inputSchema: obj({ orgId: S.org, id: { type: "string", format: "uuid" }, subject: S.str }, [
    "id",
    "subject",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "id"))}/members/${enc(str(a, "subject"))}?${orgQuery(orgOf(a, c), { explain: "1" })}`,
    ),
};
