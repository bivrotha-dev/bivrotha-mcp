import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: webhooks. */
export const tool: Tool = {
  name: "redeliver_webhook",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/deliveries/{deliveryId}/redeliver",
  description:
    "Send one webhook delivery again as a new delivery: same event and same x-bivrotha-delivery id (receivers de-duplicate on it), x-bivrotha-redelivery: true, a fresh run of attempts; the original stays as it was. Returns the new delivery (201). Fails with conflict while the webhook is disabled. redeliver_webhook_deliveries sends many after an outage.",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      deliveryId: { ...S.uuid, description: "A delivery id from GET /webhooks/{id}/deliveries" },
    },
    ["webhookId", "deliveryId"],
  ),
  run: (a, c) => {
    const path = `/webhooks/${enc(str(a, "webhookId"))}/deliveries/${enc(str(a, "deliveryId"))}`;
    return mgmt(c, `${path}/redeliver?${orgQuery(orgOf(a, c))}`, { method: "POST" });
  },
};
