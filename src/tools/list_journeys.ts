import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "list_journeys",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys",
  description:
    "List the org's journeys (GET /journeys) with status, latest version and the counters: active " +
    "enrolments, sends and suppressions (test sends are not counted). Use the ids with " +
    "list_journey_enrolments, journey_stats and journey_dry_run.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/journeys?${orgQuery(orgOf(a, c))}`),
};
