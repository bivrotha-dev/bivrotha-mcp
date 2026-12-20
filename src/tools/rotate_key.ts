import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "rotate_key",
  access: "sensitive",
  toolset: "keys",
  op: "POST /keys/{id}/rotate",
  destructive: true,
  preview: (a) => `Rotate key ${String(a.id)}: running services must switch to the new secret.`,
  description:
    "Rotate a server key; returns the new secret once. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      overlapHours: {
        type: "number",
        minimum: 0,
        maximum: 168,
        description: "Hours the old key stays valid (default 24; 0 revokes it now).",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const o = typeof a.overlapHours === "number" ? `&overlapHours=${a.overlapHours}` : "";
    return mgmt(c, `/keys/${enc(str(a, "id"))}/rotate?${q}${o}`, { method: "POST" });
  },
};
