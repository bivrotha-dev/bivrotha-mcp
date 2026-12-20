import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-92). */
export const tool: Tool = {
  name: "get_analytics_dimensions",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/dimensions",
  description:
    "The attribute paths declared as analytics dimensions (GET /analytics/dimensions): each with its event name (* for every event), when it was declared, fillRate (share of recent events that carry it) and backfill (state none|running|done, recovered, missing). Events keep up to 64 scalar attributes, declared paths first, so a declared path is read as attr.<path> in a breakdown or filter. Nothing is kept for an event whose attributes fail the sensitivity scan.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/analytics/dimensions?${orgQuery(orgOf(a, c))}`),
};
