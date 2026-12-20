import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40). */
export const tool: Tool = {
  name: "update_pull_source",
  access: "sensitive",
  toolset: "config",
  op: "PATCH /sources/pulls/{id}",
  preview: (a) => `Change pull source ${String(a.id)}.`,
  description:
    "Change a pull source (PATCH /sources/pulls/{id}): name, scheduleMinutes, config, purposes, a rotated secret, " +
    "or enabled false/true to stop or restart the schedule. The cursor is kept. Needs the user's confirmation " +
    "(confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      name: S.str,
      scheduleMinutes: { type: "integer", minimum: 15, maximum: 10080 },
      secret: S.str,
      config: { type: "object", additionalProperties: true },
      purposes: { type: "array", items: { type: "string" } },
      enabled: { type: "boolean" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    const body: Record<string, unknown> = {};
    for (const k of ["name", "scheduleMinutes", "secret", "config", "purposes", "enabled"])
      if (a[k] !== undefined) body[k] = a[k];
    return mgmt(c, `/sources/pulls/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
