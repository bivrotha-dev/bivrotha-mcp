import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (DX-75). */
export const tool: Tool = {
  name: "test_webhook",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/test",
  openWorld: true,
  description:
    "Send a signed test event (type webhook.test) to one webhook endpoint now (POST /webhooks/{id}/test) " +
    "and return the endpoint's answer (no retries). It calls the customer's own server, so tell " +
    "the user which endpoint it is before calling. webhook_deliveries shows the result later.",
  inputSchema: obj({ orgId: S.org, id: { ...S.uuid, description: "The webhook's id" } }, ["id"]),
  run: (a, c) =>
    mgmt(c, `/webhooks/${enc(str(a, "id"))}/test?${orgQuery(orgOf(a, c))}`, { method: "POST" }),
};
