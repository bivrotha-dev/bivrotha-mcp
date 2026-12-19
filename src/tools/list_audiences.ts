import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audiences",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences",
  description:
    "List audiences (segments) of an org with their definitions, purpose and k-anonymity floor.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`),
};
