import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: account export (IN-63). */
export const tool: Tool = {
  name: "account_export_schema",
  access: "read",
  toolset: "config",
  op: "GET /account/export/schema",
  description:
    "What an account export contains, without rows (GET /account/export/schema): for every table " +
    "its columns and types, the JSON Schema of a row, its scope (config or data), whether `since` " +
    "filters it, the credential columns that are removed, the tables left out and why, and the " +
    "schema version. Use it before an export to pick tables.",
  inputSchema: obj({
    orgId: S.org,
    scope: { type: "string", enum: ["config", "data", "all"] },
    tables: { type: "string", description: "comma list of tables" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/account/export/schema?${orgQuery(orgOf(a, c), {
        scope: a.scope === undefined ? undefined : str(a, "scope"),
        tables: a.tables === undefined ? undefined : str(a, "tables"),
      })}`,
    ),
};
