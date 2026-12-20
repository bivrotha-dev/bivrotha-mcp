import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_support_ticket",
  access: "read",
  toolset: "billing",
  op: "GET /support/tickets/{id}",
  description:
    "One support ticket of the org (GET /support/tickets/{id}): status, severity, when the first response is due and the answers. 404 for another org's ticket.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Ticket id, e.g. SUP-99" },
    },
    ["id"],
  ),
  run: (a, c) => mgmt(c, `/support/tickets/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
