import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "clear_aspect_override",
  access: "write",
  toolset: "events",
  op: "DELETE /aspects/{key}/override",
  destructive: true,
  description: "Remove this org's override of an aspect (DELETE /aspects/{key}/override).",
  inputSchema: obj({ orgId: S.org, key: S.str }, ["key"]),
  run: (a, c) =>
    mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
