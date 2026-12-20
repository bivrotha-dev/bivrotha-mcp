import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "list_destinations",
  access: "read",
  toolset: "config",
  op: "GET /destinations",
  description: "List configured destinations and the destination catalog.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/destinations?${orgQuery(orgOf(a, c))}`),
};
