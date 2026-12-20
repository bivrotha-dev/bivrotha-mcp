import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-106). */
export const tool: Tool = {
  name: "delete_refund",
  access: "write",
  toolset: "events",
  op: "DELETE /events/refunds/{id}",
  destructive: true,
  description:
    "Remove a refund recorded by mistake (a row from list_refunds). Revenue is net of it no more, " +
    "and a purchase it had fully refunded counts again as a conversion where the property leaves " +
    "fully refunded purchases out. The removed row is in the answer and on the audit trail " +
    "(event.refund.delete). A refund that came as a `refund` event is removed by deleting the event " +
    "(delete_events with its eventId).",
  inputSchema: obj({ orgId: S.org, id: { type: "string", description: "the refund id" } }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/events/refunds/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
