import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: schemas. */
export const tool: Tool = {
  name: "list_schema_settings",
  access: "read",
  description:
    "Per event name: allowed schema changes (none, minor, major) and sensitive attributes " +
    "with the purposes allowed to keep each.",
  inputSchema: obj({ orgId: S.org, event: S.str }),
  run: (a, c) => mgmt(c, `/schemas/settings?${orgQuery(orgOf(a, c), { event: opt(a, "event") })}`),
};
