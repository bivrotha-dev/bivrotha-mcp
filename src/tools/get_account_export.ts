import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (IN-61). */
export const tool: Tool = {
  name: "get_account_export",
  access: "read",
  toolset: "config",
  op: "GET /account/exports/{id}",
  description:
    "One account export (GET /account/exports/{id}): status, progress and, once done, its parts " +
    "with their sha256. An export kept in the platform bucket carries a download link per part, " +
    "valid for an hour; each call that issues links is audited. Call it again to follow a queued " +
    "or running export.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) => mgmt(c, `/account/exports/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
