import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_properties",
  access: "read",
  toolset: "config",
  op: "GET /properties",
  description:
    "List the properties (sites/apps) of an org, with environment, sharing mode and verified domains. deleted: true lists the ones deleted in the last 30 days (restore_property brings one back).",
  inputSchema: obj({ orgId: S.org, deleted: { type: "boolean" } }),
  run: (a, c) =>
    mgmt(c, `/properties?${orgQuery(orgOf(a, c), a.deleted === true ? { deleted: "1" } : {})}`),
};
