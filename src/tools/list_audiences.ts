import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audiences",
  access: "read",
  description:
    "List audiences (segments) of an org with their definitions, purpose and k-anonymity floor.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`),
};
