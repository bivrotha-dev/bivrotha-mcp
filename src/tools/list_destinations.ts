import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "list_destinations",
  access: "read",
  description: "List configured destinations and the destination catalog.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/destinations?${orgQuery(orgOf(a, c))}`),
};
