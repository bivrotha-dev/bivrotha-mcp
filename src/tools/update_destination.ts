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
      propertyIds: {
        type: "array",
        items: { type: "string" },
        description:
          "Only events of these properties (property ids of the organization) are delivered; omit or leave empty for every property",
      },
      environments: {
        type: "array",
        items: { type: "string", enum: ["dev", "staging", "prod"] },
        description:
          "Only events of properties in these environments are delivered; omit or leave empty for every environment",
      },
      filter: {
        type: "object",
        description:
          'Condition over the event, at most 4096 bytes: {path, eq|ne|exists|absent|gt|lt|in|contains}, {not}, {all: []}, {any: []} or {audience: "<audience id or name>"}; paths read name, property_id, subject, attributes, context, traits. Events that fail it are logged as filtered',
      },
      maxAttempts: {
        type: "integer",
        minimum: 1,
        maximum: 64,
        description:
          "Failed attempts before a delivery is dead-lettered (default 33); left out, it is reset to the default",
      },
      ratePerSec: {
        type: "number",
        minimum: 0,
        maximum: 10000,
        description:
          "Requests per second sent to the destination, 0 to 10000 (0: unlimited); left out, it is reset to unlimited",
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
        ...(a.propertyIds ? { propertyIds: a.propertyIds } : {}),
        ...(a.environments ? { environments: a.environments } : {}),
        ...(a.filter ? { filter: a.filter } : {}),
        ...(a.maxAttempts !== undefined ? { maxAttempts: a.maxAttempts } : {}),
        ...(a.maxAgeHours !== undefined ? { maxAgeHours: a.maxAgeHours } : {}),
        ...(a.ratePerSec !== undefined ? { ratePerSec: a.ratePerSec } : {}),
      }),
    );
  },
};
