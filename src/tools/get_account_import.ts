import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (OP-73). */
export const tool: Tool = {
  name: "get_account_import",
  access: "read",
  toolset: "config",
  op: "GET /account/imports/{id}",
  description:
    "One account import (GET /account/imports/{id}): status, progress and, once it has ended, the " +
    "rows loaded per table, the tables it skipped and needsCredentials, the keys, signing secrets " +
    "and connection credentials an export never holds, to create again. Call it again to follow a " +
    "queued or running import.",
  inputSchema: obj({ orgId: S.org, id: S.uuid }, ["id"]),
  run: (a, c) => mgmt(c, `/account/imports/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
