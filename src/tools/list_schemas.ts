import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: schemas. */
export const tool: Tool = {
  name: "list_schemas",
  access: "read",
  description: "List event schemas in the registry, or fetch one by event name.",
  inputSchema: obj({ orgId: S.org, event: S.str }),
  run: (a, c) => mgmt(c, `/schemas?${orgQuery(orgOf(a, c), { event: opt(a, "event") })}`),
};
