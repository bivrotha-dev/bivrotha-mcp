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
      events: {
        type: "array",
        items: {
          anyOf: [
            { type: "string" },
            {
              type: "object",
              required: ["kind"],
              additionalProperties: false,
              properties: {
                kind: {
                  type: "string",
                  enum: ["score_moved", "interest_crossed", "preference_changed"],
                },
                name: {
                  type: "string",
                  description:
                    "Model (score_moved) or interest (interest_crossed); omit for every one",
                },
                key: {
                  type: "string",
                  description: "Preference key (preference_changed); omit for every key",
                },
                crosses: {
                  type: "number",
                  exclusiveMinimum: 0,
                  maximum: 1,
                  description: "The line the value must cross",
                },
                direction: {
                  type: "string",
                  enum: ["up", "down", "either"],
                  description: "Needs crosses; default up",
                },
              },
            },
          ],
        },
        description:
          'Event names to deliver (a trailing * is a prefix; omit or leave empty for every event). A profile change kind (score_moved, interest_crossed, preference_changed, audience_entered, ...) named here delivers every change of that kind; an object {kind, name, key, crosses, direction} delivers only the changes that meet it, for example {kind: "score_moved", name: "likely_to_churn", crosses: 0.7} when the score rises from below 0.7 to 0.7 or above. Changes are opt in: an empty list or * selects none',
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
        ...(a.events ? { events: a.events } : {}),
        ...(a.eventMap ? { eventMap: a.eventMap } : {}),
        ...(a.propertyIds ? { propertyIds: a.propertyIds } : {}),
        ...(a.environments ? { environments: a.environments } : {}),
        ...(a.filter ? { filter: a.filter } : {}),
        ...(a.maxAttempts !== undefined ? { maxAttempts: a.maxAttempts } : {}),
        ...(a.maxAgeHours !== undefined ? { maxAgeHours: a.maxAgeHours } : {}),
      }),
    );
  },
};
