import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (DX-75). */
export const tool: Tool = {
  name: "list_webhooks",
  access: "read",
  toolset: "config",
  op: "GET /webhooks",
  description:
    "The webhook endpoints of the org (GET /webhooks): url, the event types each is subscribed " +
    "to, status and recent failures. Signing secrets are never returned. webhook_deliveries " +
    "lists what was sent to one.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/webhooks?${orgQuery(orgOf(a, c))}`),
};
