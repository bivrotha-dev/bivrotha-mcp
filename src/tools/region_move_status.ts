import { enc, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (CS-58). */
export const tool: Tool = {
  name: "region_move_status",
  access: "read",
  toolset: "config",
  op: "GET /region-moves/{id}",
  description:
    "A region move: status (requested, exporting, importing, verifying, cutover, erasing, done, failed, cancelled), per-table counts, when it cuts over and the error of a failed move; once done, the evidence: rows copied, verified and erased per table, the erase time and the signed deletion record. Without moveId, the org's moves, newest first.",
  inputSchema: obj({ orgId: S.org, moveId: S.uuid }, []),
  run: (a, c) => {
    const org = orgQuery(orgOf(a, c));
    const id = opt(a, "moveId");
    return mgmt(c, id ? `/region-moves/${enc(id)}?${org}` : `/region-moves?${org}`);
  },
};
