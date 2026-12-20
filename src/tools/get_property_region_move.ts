import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-Q9). */
export const tool: Tool = {
  name: "get_property_region_move",
  access: "read",
  toolset: "config",
  op: "GET /properties/{id}/region-move",
  description:
    "The latest region move of a property: status (requested, exporting, importing, verifying, cutover, erasing, done, failed), per-table counts, what was left out (report.skipped) and which tables need their credentials created again (report.needsCredentials), and the error of a failed move. 404 when the property never moved.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/properties/${enc(str(a, "propertyId"))}/region-move?${orgQuery(orgOf(a, c))}`),
};
