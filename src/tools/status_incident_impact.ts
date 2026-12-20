import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/status.md, Was I affected). */
export const tool: Tool = {
  name: "status_incident_impact",
  access: "read",
  toolset: "config",
  op: "GET /status/incidents/{id}/impact",
  description:
    "Did a status page incident touch this org (GET /status/incidents/{id}/impact): the org's " +
    "failed requests against a baseline, delayed and dead-lettered events, failed and delayed " +
    "deliveries, `affected`, and sample request ids to look up. The answer of a resolved " +
    "incident is stored; 410 impact_expired for an older incident with none.",
  inputSchema: obj({ orgId: S.org, id: S.str }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/status/incidents/${enc(str(a, "id"))}/impact?${orgQuery(orgOf(a, c))}`),
};
