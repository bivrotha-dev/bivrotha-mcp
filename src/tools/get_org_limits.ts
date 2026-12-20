import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_org_limits",
  access: "read",
  toolset: "billing",
  op: "GET /limits",
  description:
    "The limits of one org (GET /limits on the management API): `effective` rate limits (its plan's or the " +
    "operator's override, with the reason), `resources` with current use (kind, used, limit; a null limit is " +
    "unlimited) and `upcoming`, the announced changes that are not in force yet. A create past a limit answers " +
    "402 plan_limit_reached. get_limits reads the edge's own limits and needs no org.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/limits?${orgQuery(orgOf(a, c))}`),
};
