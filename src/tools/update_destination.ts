import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "update_destination",
  access: "sensitive",
  toolset: "config",
  op: "PATCH /destinations/{id}",
  openWorld: true,
  preview: (a) =>
    a.enabled !== undefined
      ? `${a.enabled ? "Enable" : "Disable"} destination ${String(a.id)}.`
      : `Change the configuration of destination ${String(a.id)}.`,
  description:
    "Change part of a destination and keep the rest (PATCH): pass only what changes. `config` merges key by key, so to rotate one " +
    "secret pass just that key; a value of null removes a key, and a key left out keeps its value (secrets are never shown, only " +
    "{set, last4, setAt}). Also enable/disable, the consent fields (requirePurposes, regions), acceptTestEvents and delivery " +
    "(maxBatch, maxPerSecond, ordering). Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.str,
      name: S.str,
      config: {
        type: "object",
        description:
          "Keys to set or remove: a string, a number (for an integer key such as pixel_id), a boolean, or null to remove the key. Keys left out are kept.",
        additionalProperties: { type: ["string", "number", "boolean", "null"] },
      },
      acceptTestEvents: {
        type: "boolean",
        description:
          "Also receive test events (X-Bivrotha-Test); an ads destination then needs the vendor's test code in config",
      },
      requirePurposes: {
        type: "array",
        items: { type: "string" },
        description:
          "Purposes the person must hold besides the destination's own (for example personalization); an empty list clears it",
      },
      regions: {
        type: "array",
        items: { type: "string" },
        description:
          "Only people in these regions (DE, US-CA, EU, EEA, UK); an empty list means everywhere",
      },
      delivery: {
        type: "object",
        properties: {
          maxBatch: {
            type: "integer",
            minimum: 1,
            description: "Events per request, at most the catalog entry's limits.maxBatch",
          },
          maxPerSecond: {
            type: "number",
            minimum: 0,
            description: "Requests per second at most; 0 = no limit",
          },
          ordering: { type: "string", enum: ["none", "per_subject"] },
        },
      },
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
          "Failed attempts before a delivery is dead-lettered (default 33); left out, it is kept",
      },
      ratePerSec: {
        type: "number",
        minimum: 0,
        maximum: 10000,
        description:
          "Requests per second sent to the destination, 0 to 10000 (0: unlimited; the same setting as delivery.maxPerSecond); left out, it is kept",
      },
      maxAgeHours: {
        type: "integer",
        minimum: 1,
        maximum: 168,
        description:
          "Hours a delivery is retried after it was queued (default 24); left out, it is kept",
      },
      enabled: { type: "boolean" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) => {
    if (a.catalogId !== undefined)
      throw new Error("catalogId cannot change; create a new destination instead");
    const path = `/destinations/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`;
    const keep = [
      "name",
      "enabled",
      "config",
      "events",
      "eventMap",
      "propertyIds",
      "environments",
      "filter",
      "maxAttempts",
      "maxAgeHours",
      "acceptTestEvents",
      "requirePurposes",
      "regions",
      "delivery",
      "ratePerSec",
    ];
    const body = Object.fromEntries(keep.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]));
    if (!Object.keys(body).length) throw new Error("pass at least one field to change");
    return mgmt(c, path, { method: "PATCH", ...json(body) });
  },
};
