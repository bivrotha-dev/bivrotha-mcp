import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "revenue_report",
  access: "read",
  toolset: "analytics",
  op: "GET /events/revenue",
  description:
    "Gross, refunded and net revenue per currency in [from, to); subject (any identifier) " +
    "gives one person's lifetime value. refundsBy purchase (default) puts a refund in the period of " +
    "its purchase, refund in the period of its own date; kind (comma list of refund, cancellation, " +
    "return, chargeback) narrows the refunds; the answer splits refunded byKind and counts " +
    "fullyRefundedOrders. by answers per coupon, offer_id, channel, " +
    "payment_method, owner (the seller of an order's lines) or group (the store) instead, " +
    "as rows of {key, currency, orders, gross, refunded, net}. stream reports one revenue stream " +
    "(revenue by default: purchases and subscription starts; gmv, fees, tax, ... from " +
    "revenue_streams); by stream lists every stream side by side as rows of {stream, currency, " +
    "orders, gross, refunded, net}. Streams are never added together. When the org has a " +
    "reporting currency the answer also has `total` {currency, orders, gross, refunded, net, " +
    "unconverted}, the same events in that currency; `units` lists values that are not money " +
    "(points, credits, tokens; set_unit) on lines of their own, never converted and never in the total. " +
    "channel keeps the purchases of one sales channel (a refund follows its purchase); groupBy channel " +
    "answers one report per channel as {channels: [{channel, currencies}]}. Each currency row also has " +
    "gmv (the sales volume of marketplace sellers), fees (what the platform took on those sales and " +
    "the fees of purchases) and takeRate (fees / gmv, four places, null without sales volume): the " +
    "platform's own revenue is fees, gmv is the sellers' sales, and none is added to gross. " +
    "Sales volume is not revenue: see gmv_report.",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      propertyId: S.property,
      subject: S.str,
      refundsBy: { type: "string", enum: ["purchase", "refund"] },
      kind: { type: "string", description: "comma list: refund, cancellation, return, chargeback" },
      by: {
        type: "string",
        enum: ["coupon", "offer_id", "channel", "payment_method", "owner", "group", "stream"],
      },
      stream: {
        type: "string",
        description: "a revenue stream (default revenue); not with by",
      },
      channel: { type: "string", description: "only this sales channel (a lower-case slug)" },
      groupBy: { type: "string", enum: ["channel"], description: "one report per sales channel" },
    },
    ["from", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/revenue?${orgQuery(orgOf(a, c), {
        from: str(a, "from"),
        to: str(a, "to"),
        propertyId: opt(a, "propertyId"),
        subject: opt(a, "subject"),
        refundsBy: opt(a, "refundsBy"),
        kind: opt(a, "kind"),
        by: opt(a, "by"),
        stream: opt(a, "stream"),
        channel: opt(a, "channel"),
        groupBy: opt(a, "groupBy"),
      })}`,
    ),
};
