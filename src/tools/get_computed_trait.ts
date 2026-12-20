import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-85). */
export const tool: Tool = {
  name: "get_computed_trait",
  access: "read",
  toolset: "people",
  op: "GET /computed-traits/{name}",
  description:
    "One computed trait with its build state (GET /computed-traits/{name}): `status` (pending: the engine has not loaded the definition yet, about 15 seconds; backfilling: it is replaying stored events into the new counter; ready), `backfill` (processed, total, startedAt, finishedAt, scope: all_stored_events, or events_with_captured_attributes for a trait that reads event attributes), `coverage` (profiles, withValue, at: counted hourly, null until the first count) and `lastComputedAt`. A new trait counts from the moment it is defined; history is rebuilt as `backfill.scope` says. Answers 404 for a name that is not a trait.",
  inputSchema: obj({ orgId: S.org, name: S.str }, ["name"]),
  run: (a, c) => mgmt(c, `/computed-traits/${enc(str(a, "name"))}?${orgQuery(orgOf(a, c))}`),
};
