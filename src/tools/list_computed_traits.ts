import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "list_computed_traits",
  access: "read",
  toolset: "people",
  op: "GET /computed-traits",
  description:
    "The computed traits of the org (GET /computed-traits): counters and aggregates over events that every profile returns under `computed`, each with its event, filter, aggregate and window.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/computed-traits?${orgQuery(orgOf(a, c))}`),
};
