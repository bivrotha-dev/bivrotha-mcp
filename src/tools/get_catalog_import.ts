import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (RC-27). */
export const tool: Tool = {
  name: "get_catalog_import",
  access: "read",
  toolset: "catalog",
  output: OUT.get_catalog_import,
  description:
    "A catalog import by id: status (queued, running, succeeded, failed, cancelled), progress (bytesRead, linesRead, upserted, skipped, rejected, deleted) and its error. With `rejects: true`, the rejected lines instead, as an array of {line, reason, raw}. Call it again to follow a running import.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      rejects: { type: "boolean", description: "Return the rejected lines instead of the status" },
    },
    ["id"],
  ),
  run: async (a, c) => {
    const q = orgQuery(orgOf(a, c), { id: str(a, "id") });
    const r = await mgmt(c, `/catalogs/items/import${a.rejects ? "/rejects" : ""}?${q}`);
    if (!a.rejects) return r;
    // The rejects answer is NDJSON: call() hands back text for several lines and an object for one.
    if (typeof r === "string")
      return r
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l) as unknown);
    return r === null ? [] : [r];
  },
};
