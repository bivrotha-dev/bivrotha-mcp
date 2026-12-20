import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "list_refunds",
  access: "read",
  toolset: "events",
  op: "GET /events/refunds",
  description:
    "Refunds recorded against purchases with their status (applied, pending, ...), kind, date, lines and fullyRefunded; eventId or orderId narrows them.",
  inputSchema: obj({ orgId: S.org, eventId: S.uuid, orderId: S.str }),
  run: (a, c) =>
    mgmt(
      c,
      `/events/refunds?${orgQuery(orgOf(a, c), { eventId: opt(a, "eventId"), orderId: opt(a, "orderId") })}`,
    ),
};
