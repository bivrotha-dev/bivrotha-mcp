import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: network (docs/network-rules.md#how-to-report). */
export const tool: Tool = {
  name: "network_reports",
  access: "read",
  toolset: "config",
  op: "GET /network/reports",
  description:
    "The reports the org made about other network members, newest first, each with its status (received, reviewing, closed) and the outcome once closed.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/network/reports?${orgQuery(orgOf(a, c))}`),
};
