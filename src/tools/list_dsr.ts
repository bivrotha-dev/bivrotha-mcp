import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests (DX-75). */
export const tool: Tool = {
  name: "list_dsr",
  access: "read",
  toolset: "people",
  op: "GET /dsr",
  description:
    "Data subject requests (access, delete, opt_out, rectify, restrict, object, portability), " +
    "newest first (GET /dsr): status, kind, jurisdiction and the statutory deadline. Filter by " +
    "status, kind, overdue: true or caseId; page with cursor (nextCursor); group: 'case' lists one " +
    "row per case. get_dsr reads one with its evidence.",
  inputSchema: obj({
    orgId: S.org,
    status: S.str,
    kind: S.str,
    overdue: { type: "boolean" },
    caseId: S.str,
    group: { enum: ["case"] },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/dsr?${orgQuery(orgOf(a, c), {
        status: opt(a, "status"),
        kind: opt(a, "kind"),
        overdue: a.overdue === true ? "true" : undefined,
        caseId: opt(a, "caseId"),
        group: opt(a, "group"),
        cursor: opt(a, "cursor"),
        limit: num(a, "limit"),
      })}`,
    ),
};
