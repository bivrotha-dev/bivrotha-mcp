import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (OP-86). */
export const tool: Tool = {
  name: "get_webhook_delivery",
  access: "read",
  toolset: "config",
  op: "GET /webhooks/{id}/deliveries/{deliveryId}",
  description:
    "One delivery of a management webhook with its payload: the event exactly as it is sent (GET /webhooks/{id}/deliveries/{deliveryId}). status is pending, done, dead or held (queued while the webhook was disabled; sent when it is switched on, dead after 24 hours); redeliveryOf names the delivery a redelivery repeats. Rows are kept 30 days.",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      deliveryId: { ...S.uuid, description: "A delivery id from webhook_deliveries" },
    },
    ["webhookId", "deliveryId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/webhooks/${enc(str(a, "webhookId"))}/deliveries/${enc(str(a, "deliveryId"))}?${orgQuery(orgOf(a, c))}`,
    ),
};
