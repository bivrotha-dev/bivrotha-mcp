import { mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "refund_event",
  access: "write",
  toolset: "events",
  op: "POST /events/refunds",
  openWorld: true,
  description:
    "Refund a purchase in full (omit amount) or in part, naming it by eventId or by orderId " +
    "(exactly one; propertyId narrows an order id two properties share, 409 order_ambiguous " +
    "otherwise). A purchase not stored yet gets a pending refund that applies when it arrives; " +
    "422 when it exceeds what is left. refundId makes the call once-only (a repeat returns the " +
    "stored refund). kind is refund, cancellation, return or chargeback; occurredAt is when the " +
    "money went back (the revenue report's accounting period); method is how it went back " +
    "(original, the default, or card, bank, wallet, points, store_credit, gift_card, crypto, other: " +
    "store_credit is a credit the person can spend on a later purchase); items are lines " +
    "{item_id, quantity, amount} (when every line has an amount and amount is omitted, the " +
    "refund is their sum).",
  inputSchema: obj(
    {
      orgId: S.org,
      eventId: S.uuid,
      orderId: { type: "string", minLength: 1, maxLength: 256 },
      propertyId: S.property,
      refundId: { type: "string", minLength: 1, maxLength: 128 },
      kind: { type: "string", enum: ["refund", "cancellation", "return", "chargeback"] },
      method: {
        type: "string",
        enum: [
          "original",
          "card",
          "bank",
          "wallet",
          "points",
          "store_credit",
          "gift_card",
          "crypto",
          "other",
        ],
      },
      occurredAt: { type: "string", format: "date-time" },
      items: {
        type: "array",
        maxItems: 100,
        items: obj(
          {
            item_id: { type: "string" },
            quantity: { type: "integer", minimum: 1 },
            amount: { type: "string", description: 'decimal string, e.g. "4.50"' },
          },
          ["item_id"],
        ),
      },
      amount: { type: "string", description: 'decimal string, e.g. "12.30"' },
      currency: { type: "string", description: "ISO 4217, upper case" },
      reason: S.str,
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/refunds?${orgQuery(orgOf(a, c))}`,
      post({
        ...(opt(a, "eventId") ? { eventId: opt(a, "eventId") } : {}),
        ...(opt(a, "orderId") ? { orderId: opt(a, "orderId") } : {}),
        ...(opt(a, "propertyId") && opt(a, "orderId") ? { propertyId: opt(a, "propertyId") } : {}),
        ...(opt(a, "refundId") ? { refundId: opt(a, "refundId") } : {}),
        ...(opt(a, "kind") ? { kind: opt(a, "kind") } : {}),
        ...(opt(a, "method") ? { method: opt(a, "method") } : {}),
        ...(opt(a, "occurredAt") ? { occurredAt: opt(a, "occurredAt") } : {}),
        ...(Array.isArray(a.items) ? { items: a.items } : {}),
        ...(opt(a, "amount") ? { amount: opt(a, "amount") } : {}),
        ...(opt(a, "currency") ? { currency: opt(a, "currency")?.toUpperCase() } : {}),
        reason: opt(a, "reason") ?? "",
      }),
    ),
};
