import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: sources. */
export const tool: Tool = {
  name: "rotate_source",
  access: "sensitive",
  toolset: "events",
  op: "POST /sources/{id}/rotate",
  destructive: true,
  preview: (a) =>
    `Rotate the key of source ${String(a.id)}: its clients must switch to the new key before the old one expires.`,
  description:
    "Give a source a new key: a public source gets a new public key, a server source a new secret (returned once). The old key keeps working for overlapHours. Needs the user's confirmation (confirmationToken).",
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
    return mgmt(c, `/sources/${enc(str(a, "id"))}/rotate?${q}${o}`, { method: "POST" });
  },
};
