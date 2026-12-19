import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "clear_aspect_override",
  access: "write",
  description: "Remove this org's override of an aspect (DELETE /aspects/{key}/override).",
  inputSchema: obj({ orgId: S.org, key: S.str }, ["key"]),
  run: (a, c) =>
    mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
