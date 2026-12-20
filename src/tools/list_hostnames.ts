import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: config (OP-103). */
export const tool: Tool = {
  name: "list_hostnames",
  access: "read",
  toolset: "config",
  op: "GET /hostnames",
  description:
    "The org's custom hostnames (GET /hostnames) with their purpose (collection, preference_centre or " +
    "pages), verification and certificate status and the CNAME target. It changes nothing.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/hostnames?${orgQuery(orgOf(a, c))}`),
};
