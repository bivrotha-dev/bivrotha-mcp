import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-18). */
export const tool: Tool = {
  name: "get_property_reset_job",
  access: "read",
  toolset: "config",
  op: "GET /properties/{id}/reset",
  description:
    "State of the latest reset of a property (reset_property): state (none, queued, running, done, failed, cancelled), phase, error, startedAt and finishedAt. For a seed use get_property_job.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) => mgmt(c, `/properties/${enc(str(a, "propertyId"))}/reset?${orgQuery(orgOf(a, c))}`),
};
