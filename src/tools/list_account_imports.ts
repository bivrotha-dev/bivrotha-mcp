import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (OP-73). */
export const tool: Tool = {
  name: "list_account_imports",
  access: "read",
  toolset: "config",
  op: "GET /account/imports",
  description:
    "Account imports of the organisation, newest first (GET /account/imports): status, scope, " +
    "source, counts and the credentials to create again.",
  inputSchema: obj({ orgId: S.org, limit: { type: "integer", minimum: 1, maximum: 100 } }),
  run: (a, c) =>
    mgmt(
      c,
      `/account/imports?${orgQuery(orgOf(a, c), { limit: a.limit === undefined ? undefined : String(a.limit) })}`,
    ),
};
