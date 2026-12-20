import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audiences",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences",
  description:
    "List audiences (segments) of an org with their definitions, purpose and k-anonymity floor. groupId lists only the audiences a group owns. dependsOn lists the audiences (ids) a definition reads through its audience rules.",
  inputSchema: obj({
    orgId: S.org,
    groupId: {
      type: "string",
      minLength: 1,
      maxLength: 256,
      description: "Only the audiences owned by this group.",
    },
  }),
  run: (a, c) => mgmt(c, `/audiences?${orgQuery(orgOf(a, c), { groupId: opt(a, "groupId") })}`),
};
