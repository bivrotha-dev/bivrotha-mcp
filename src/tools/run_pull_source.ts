import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40). */
export const tool: Tool = {
  name: "run_pull_source",
  access: "write",
  toolset: "config",
  op: "POST /sources/pulls/{id}/run",
  description:
    "Run a pull source now (POST /sources/pulls/{id}/run): queues a run (202 with its job) that reads at " +
    "most 5,000 records or 60 seconds and continues from its cursor next time. 409 conflict while a run is " +
    "open. Follow it with list_pull_runs.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/sources/pulls/${enc(str(a, "id"))}/run?${orgQuery(orgOf(a, c))}`, post({})),
};
