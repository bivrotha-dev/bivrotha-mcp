import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: units that are not currencies (EV-54). */
export const tool: Tool = {
  name: "delete_unit",
  access: "write",
  toolset: "analytics",
  op: "DELETE /events/units/{code}",
  description:
    "Remove a registered unit. Values already stored keep it (revenue_report lists them as unregistered); new values sent with the code are accepted with the warning units:unregistered and are not rounded.",
  inputSchema: obj({ orgId: S.org, code: { type: "string" } }, ["code"]),
  run: (a, c) =>
    mgmt(c, `/events/units/${enc(str(a, "code").toUpperCase())}?${orgQuery(orgOf(a, c), {})}`, {
      method: "DELETE",
    }),
};
