import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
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
    "Change part of a destination and keep the rest (PATCH): pass only what changes. `config` merges key by key, so to rotate one " +
    "secret pass just that key; a value of null removes a key, and a key left out keeps its value (secrets are never shown, only " +
    "{set, last4, setAt}). Also enable/disable, the consent fields (requirePurposes, regions), acceptTestEvents and delivery " +
    "(maxBatch, maxPerSecond, ordering). Needs the user's confirmation (confirmationToken).",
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
          maxBatch: { type: "integer", minimum: 1, description: "Events per request, at most the catalog entry's limits.maxBatch" },
          maxPerSecond: { type: "number", minimum: 0, description: "Requests per second at most; 0 = no limit" },
          ordering: { type: "string", enum: ["none", "per_subject"] },
        },
      },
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
          "Failed attempts before a delivery is dead-lettered (default 33); left out, it is kept",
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
    const path = `/destinations/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`;
    const keep = [
      "name",
      "enabled",
      "config",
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
    ];
    const body = Object.fromEntries(keep.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]));
    if (!Object.keys(body).length) throw new Error("pass at least one field to change");
    return mgmt(c, path, { method: "PATCH", ...json(body) });
  },
};
