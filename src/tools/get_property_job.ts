import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-18). */
export const tool: Tool = {
  name: "get_property_job",
  access: "read",
  toolset: "config",
  op: "GET /properties/{id}/seed",
  description:
    "State of the latest seed of a property (seed_property): state (none, queued, running, done, failed, cancelled), profilesDone, eventsDone, profiles, days, phase, error, startedAt and finishedAt. For a reset use get_property_reset_job.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) => mgmt(c, `/properties/${enc(str(a, "propertyId"))}/seed?${orgQuery(orgOf(a, c))}`),
};
