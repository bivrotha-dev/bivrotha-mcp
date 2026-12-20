import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40). */
export const tool: Tool = {
  name: "list_pull_runs",
  access: "read",
  toolset: "config",
  op: "GET /sources/pulls/{id}/runs",
  description:
    "Runs of a pull source, newest first (GET /sources/pulls/{id}/runs): status, records fetched, accepted, " +
    "duplicates (already queued by a webhook or an earlier run), rejected, and why a run stopped early " +
    "(records, seconds or quota).",
  inputSchema: obj(
    { orgId: S.org, id: S.uuid, limit: { type: "integer", minimum: 1, maximum: 100 } },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/sources/pulls/${enc(str(a, "id"))}/runs?${orgQuery(orgOf(a, c), { limit: a.limit === undefined ? undefined : String(a.limit) })}`,
    ),
};
