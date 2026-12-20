import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (docs/limits.md#raising-a-limit). */
export const tool: Tool = {
  name: "list_limit_increase_requests",
  access: "read",
  toolset: "billing",
  op: "GET /limits/increase-requests",
  description:
    "The org's requests for a higher rate limit, newest first (GET /limits/increase-requests), each " +
    "open, approved or declined, with the scope, the value asked for and the operator's note.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/limits/increase-requests?${orgQuery(orgOf(a, c))}`),
};
