import { enc, json, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "update_destination",
  access: "sensitive",
  preview: (a) =>
    a.enabled !== undefined
      ? `${a.enabled ? "Enable" : "Disable"} destination ${String(a.id)}.`
      : `Change the configuration of destination ${String(a.id)}.`,
  description:
    "Change a destination's name/config, or enable/disable it (pass only enabled). Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.str,
      name: S.str,
      catalogId: S.str,
      config: { type: "object", additionalProperties: { type: "string" } },
      enabled: { type: "boolean" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    const path = `/destinations/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`;
    if (typeof a.enabled === "boolean")
      return mgmt(c, path, { method: "PATCH", ...json({ enabled: a.enabled }) });
    if (!a.config) throw new Error("config is required (or pass enabled)");
    return mgmt(
      c,
      path,
      put({
        config: a.config,
        ...(a.name ? { name: a.name } : {}),
        ...(a.catalogId ? { catalogId: a.catalogId } : {}),
      }),
    );
  },
};
