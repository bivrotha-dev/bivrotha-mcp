import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks. */
export const tool: Tool = {
  name: "webhook_rotate_secret",
  access: "sensitive",
  toolset: "config",
  op: "POST /webhooks/{id}/secret/rotate",
  destructive: true,
  preview: (a) =>
    `Replace the signing secret of webhook ${String(a.webhookId)}: the old secret stops signing now and deliveries fail verification at the receiver until the new one is installed.`,
  description:
    "Replace a webhook's signing secret and return the new bvwhsec_ secret once (store it in a secret manager, never in chat logs). The old secret stops signing at once; the webhook stays enabled. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, webhookId: S.uuid, confirm: S.confirm }, ["webhookId"]),
  run: (a, c) =>
    mgmt(c, `/webhooks/${enc(str(a, "webhookId"))}/secret/rotate?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    }),
};
