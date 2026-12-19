import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-27). */
export const tool: Tool = {
  name: "get_catalog_import",
  access: "read",
  description:
    "A catalog import by id: status (queued, running, succeeded, failed, cancelled), progress (bytesRead, linesRead, upserted, skipped, rejected, deleted) and its error. With `rejects: true`, the rejected lines instead ({line, reason, raw} per NDJSON line). Call it again to follow a running import.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      rejects: { type: "boolean", description: "Return the rejected lines instead of the status" },
    },
    ["id"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c), { id: str(a, "id") });
    return mgmt(c, `/catalogs/items/import${a.rejects ? "/rejects" : ""}?${q}`);
  },
};
