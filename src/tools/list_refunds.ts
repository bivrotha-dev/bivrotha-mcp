import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "list_refunds",
  access: "read",
  toolset: "events",
  op: "GET /events/refunds",
  description: "Refunds recorded against purchases with their status (applied, pending, ...).",
  inputSchema: obj({ orgId: S.org, eventId: S.uuid }),
  run: (a, c) =>
    mgmt(c, `/events/refunds?${orgQuery(orgOf(a, c), { eventId: opt(a, "eventId") })}`),
};
