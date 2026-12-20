import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-18). */
export const tool: Tool = {
  name: "reset_property",
  access: "sensitive",
  toolset: "config",
  op: "POST /properties/{id}/reset",
  description:
    "Remove every event, profile and consent record of a NON-PRODUCTION property (environment dev or staging, or test mode on); keys, schemas, audiences and settings stay. A production property answers 409 reset_refused_prod. confirm must be the property's name. dryRun: true answers what would be removed and queues nothing. Otherwise a job is queued: {jobId, kind}; read progress with get_property_reset_job. Rights requests and their tombstones are compliance records and stay.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      confirm: { type: "string", description: "The property's name (its id when it has none)" },
      dryRun: { type: "boolean" },
    },
    ["propertyId", "confirm"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/reset?${orgQuery(orgOf(a, c))}`,
      post({ confirm: str(a, "confirm"), ...(a.dryRun === true ? { dryRun: true } : {}) }),
    ),
};
