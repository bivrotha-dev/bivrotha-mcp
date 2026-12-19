import { enc, json, mgmt, obj, orgOf, orgQuery, S, str, strs } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "update_source",
  access: "write",
  toolset: "events",
  op: "PATCH /sources/{id}",
  description:
    "Change a source's tags, silentAfterMinutes (alert when it sends nothing for that long; null turns it off), or a public source's allowedOrigins and appIds (each list replaces the stored one). The name and the kind cannot change; the built-in `default` source cannot be edited.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      tags: strs,
      allowedOrigins: strs,
      appIds: strs,
      silentAfterMinutes: { type: ["integer", "null"], minimum: 5, maximum: 10080 },
    },
    ["id"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, confirm: _c, ...body } = a;
    return mgmt(c, `/sources/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
