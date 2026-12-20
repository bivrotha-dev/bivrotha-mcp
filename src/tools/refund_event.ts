import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "refund_event",
  access: "write",
  toolset: "events",
  op: "POST /events/refunds",
  openWorld: true,
  description:
    "Refund a purchase event in full (omit amount) or in part. A purchase not stored yet gets " +
    "a pending refund that applies when it arrives; 422 when it exceeds what is left.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventId: S.uuid,
      amount: { type: "string", description: 'decimal string, e.g. "12.30"' },
      currency: { type: "string", description: "ISO 4217, upper case" },
      reason: S.str,
    },
    ["eventId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/refunds?${orgQuery(orgOf(a, c))}`,
      post({
        eventId: str(a, "eventId"),
        ...(opt(a, "amount") ? { amount: opt(a, "amount") } : {}),
        ...(opt(a, "currency") ? { currency: opt(a, "currency")?.toUpperCase() } : {}),
        reason: opt(a, "reason") ?? "",
      }),
    ),
};
