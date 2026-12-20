import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): the site index, its committed capacity and status history. */
export const tool: Tool = {
  name: "lookalike_index",
  access: "read",
  toolset: "analytics",
  op: "GET /lookalike/index",
  description:
    "The organization's site lookalike index: status (none, queued, building, ready, storage_capped, failed), engineStatus, statusSince, rows against rowCap (the capacity the plan commits: Free 10,000, Growth/Network/Business 500,000, Enterprise 2,000,000), lastError of a failed build, coverage, recall@10, weak, and `history`, the last 50 status changes newest first (set history false to leave it out).",
  inputSchema: obj(
    {
      orgId: S.org,
      history: {
        type: "boolean",
        description: "false leaves the status history out (default true)",
      },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/lookalike/index?${orgQuery(orgOf(a, c), { history: a.history === false ? "0" : undefined })}`,
    ),
};
