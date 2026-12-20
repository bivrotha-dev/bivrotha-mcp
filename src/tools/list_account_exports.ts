import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (IN-61). */
export const tool: Tool = {
  name: "list_account_exports",
  access: "read",
  toolset: "config",
  op: "GET /account/exports",
  description:
    "Account exports and export schedules of the organisation, newest first (GET /account/exports): " +
    "status (queued, running, done, failed, cancelled, expired), scope, tables, parts with " +
    "checksums and the schedule.",
  inputSchema: obj({ orgId: S.org, limit: { type: "integer", minimum: 1, maximum: 100 } }),
  run: (a, c) =>
    mgmt(
      c,
      `/account/exports?${orgQuery(orgOf(a, c), { limit: a.limit === undefined ? undefined : String(a.limit) })}`,
    ),
};
