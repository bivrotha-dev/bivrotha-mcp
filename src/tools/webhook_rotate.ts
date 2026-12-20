import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: webhooks (IN-46). */
export const tool: Tool = {
  name: "webhook_rotate",
  access: "write",
  toolset: "config",
  op: "POST /webhooks/{id}/rotate",
  description:
    "Rotate a webhook's signing secret with an overlap (POST /webhooks/{id}/rotate) and return the new bvwhsec_ secret once " +
    "(store it in a secret manager, never in chat logs). For overlapHours (default 24, at most 168, 0 = none) the old secret keeps " +
    "signing next to the new one: x-bivrotha-signature carries two v1 values, so the receiver can switch without a failed delivery. " +
    "previousSecretExpiresAt says when the old one stops. Use webhook_rotate_secret to replace the secret at once (leaked secret).",
  inputSchema: obj(
    {
      orgId: S.org,
      webhookId: S.uuid,
      overlapHours: {
        type: "integer",
        minimum: 0,
        maximum: 168,
        description: "Hours the old secret keeps signing (default 24)",
      },
    },
    ["webhookId"],
  ),
  run: (a, c) =>
    mgmt(c, `/webhooks/${enc(str(a, "webhookId"))}/rotate?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json(a.overlapHours === undefined ? {} : { overlapHours: a.overlapHours }),
    }),
};
