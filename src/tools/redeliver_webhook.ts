import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: webhooks. */
export const tool: Tool = {
  name: "redeliver_webhook",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/deliveries/{deliveryId}/redeliver",
  description:
    "Send one webhook delivery again: same event and same x-bivrotha-delivery id (receivers de-duplicate on it), with a fresh run of attempts. Fails with conflict while the webhook is disabled.",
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
