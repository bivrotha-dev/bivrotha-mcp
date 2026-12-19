import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_properties",
  access: "read",
  description:
    "List the properties (sites/apps) of an org, with environment, sharing mode and verified domains.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/properties?${orgQuery(orgOf(a, c))}`),
};
