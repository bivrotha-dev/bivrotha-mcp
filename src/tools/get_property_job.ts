import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-18). */
export const tool: Tool = {
  name: "get_property_job",
  access: "read",
  toolset: "config",
  op: "GET /properties/{id}/seed",
  description:
    "State of the latest reset or seed of a property: state (none, queued, running, done, failed, cancelled), profilesDone, eventsDone, profiles, days, phase, error, startedAt and finishedAt. kind is reset (reset_property) or seed (seed_property).",
  inputSchema: obj(
    { orgId: S.org, propertyId: S.property, kind: { type: "string", enum: ["reset", "seed"] } },
    ["propertyId", "kind"],
  ),
  run: (a, c) => {
    const kind = a.kind === "seed" ? "seed" : "reset";
    return mgmt(c, `/properties/${enc(str(a, "propertyId"))}/${kind}?${orgQuery(orgOf(a, c))}`);
  },
};
