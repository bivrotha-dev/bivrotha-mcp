import { enc, json, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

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
      catalogId: {
        type: "string",
        description:
          "Catalog id (crm.<name>, ads.<name>, ...) or an alias such as the bare name; the answer carries the canonical id",
      },
      config: { type: "object", additionalProperties: { type: "string" } },
      eventMap: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          "Event name -> the name the destination receives, sent as it is (for example offer_made -> Lead)",
      },
      maxAttempts: {
        type: "integer",
        minimum: 1,
        maximum: 64,
        description:
          "Failed attempts before a delivery is dead-lettered (default 33); left out, it is reset to the default",
      },
      maxAgeHours: {
        type: "integer",
        minimum: 1,
        maximum: 168,
        description:
          "Hours a delivery is retried after it was queued (default 24); left out, it is reset to the default",
      },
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
        ...(a.eventMap ? { eventMap: a.eventMap } : {}),
        ...(a.maxAttempts !== undefined ? { maxAttempts: a.maxAttempts } : {}),
        ...(a.maxAgeHours !== undefined ? { maxAgeHours: a.maxAgeHours } : {}),
      }),
    );
  },
};
