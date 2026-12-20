import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: operations. */
export const tool: Tool = {
  name: "get_job",
  access: "read",
  toolset: "config",
  op: "GET /jobs/{id}",
  description:
    "One management job by id (GET /jobs/{id}): kind, status (queued, running, succeeded, " +
    "failed, cancelled), progress and, once it has ended, its result or error. Call it again to " +
    "follow a job that is still queued or running.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) => mgmt(c, `/jobs/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
