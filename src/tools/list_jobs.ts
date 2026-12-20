import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: operations. */
export const tool: Tool = {
  name: "list_jobs",
  access: "read",
  toolset: "config",
  op: "GET /jobs",
  description:
    "Long-running management operations of the org (imports, exports, bulk requests, backfills), " +
    "newest first (GET /jobs). kind is `<area>.<verb>` such as events.import; status is queued, " +
    "running, succeeded, failed or cancelled (comma list = any of); page with cursor (or all: " +
    "true for every page). Only jobs the token may read are listed.",
  inputSchema: obj({
    orgId: S.org,
    kind: S.str,
    status: S.str,
    sort: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/jobs",
      orgQuery(orgOf(a, c), {
        kind: opt(a, "kind"),
        status: opt(a, "status"),
        sort: opt(a, "sort"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
