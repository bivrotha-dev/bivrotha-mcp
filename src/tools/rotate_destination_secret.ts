import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (sensitive: the receiver must switch to the new secret). */
export const tool: Tool = {
  name: "rotate_destination_secret",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/rotate-secret",
  destructive: true,
  preview: (a) =>
    a.finish === true
      ? `Finish the secret rotation of destination ${String(a.id)}: the old secret stops signing.`
      : `Rotate the signing secret of destination ${String(a.id)}: receivers must accept the new secret.`,
  description:
    "Rotate the signing secret of a destination whose catalog entry has `rotates: secret` (webhook.signed). " +
    "Returns the new secret once; both secrets sign until finish is true. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      finish: {
        type: "boolean",
        description: "Drop the previous secret (end the rotation) instead of starting one",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/${enc(str(a, "id"))}/rotate-secret?${orgQuery(orgOf(a, c))}`,
      post({ finish: a.finish === true }),
    ),
};
