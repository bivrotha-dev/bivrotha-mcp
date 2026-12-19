import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "create_destination",
  access: "sensitive",
  preview: (a) =>
    `Create destination "${String(a.name)}" (${String(a.catalogId)}): data will be sent to it.`,
  description:
    "Create a destination from the catalog. Data leaves Bivrotha, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      catalogId: {
        type: "string",
        description:
          "Catalog id (crm.<name>, ads.<name>, ...) or an alias such as the bare name; the answer carries the canonical id",
      },
      name: S.str,
      config: {
        type: "object",
        description:
          "Config keys: a string, a number for an integer key (pixel_id: 123456), or a boolean",
        additionalProperties: { type: ["string", "number", "boolean"] },
      },
      acceptTestEvents: {
        type: "boolean",
        description: "Also receive test events (X-Bivrotha-Test); default false",
      },
      requirePurposes: {
        type: "array",
        items: { type: "string" },
        description: "Purposes the person must hold besides the destination's own (for example personalization)",
      },
      regions: {
        type: "array",
        items: { type: "string" },
        description: "Only people in these regions (DE, US-CA, EU, EEA, UK); omit for everywhere",
      },
      delivery: {
        type: "object",
        properties: {
          maxBatch: { type: "integer", minimum: 1, description: "Events per request, at most the catalog entry's limits.maxBatch (default 1)" },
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
      captureBodies: {
        type: "string",
        enum: ["off", "failed", "all"],
        description:
          "Keep the redacted request and reply of deliveries for 7 days: off, failed (default) or all",
      },
      maxAttempts: {
        type: "integer",
        minimum: 1,
        maximum: 64,
        description: "Failed attempts before a delivery is dead-lettered (default 33)",
      },
      maxAgeHours: {
        type: "integer",
        minimum: 1,
        maximum: 168,
        description: "Hours a delivery is retried after it was queued (default 24)",
      },
      confirm: S.confirm,
    },
    ["catalogId", "name", "config"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations?${orgQuery(orgOf(a, c))}`,
      post({
        catalogId: a.catalogId,
        name: a.name,
        config: a.config,
        ...(a.eventMap ? { eventMap: a.eventMap } : {}),
        ...(a.propertyIds ? { propertyIds: a.propertyIds } : {}),
        ...(a.environments ? { environments: a.environments } : {}),
        ...(a.filter ? { filter: a.filter } : {}),
        ...(a.captureBodies ? { captureBodies: a.captureBodies } : {}),
        ...(a.maxAttempts !== undefined ? { maxAttempts: a.maxAttempts } : {}),
        ...(a.maxAgeHours !== undefined ? { maxAgeHours: a.maxAgeHours } : {}),
        ...(a.acceptTestEvents !== undefined ? { acceptTestEvents: a.acceptTestEvents } : {}),
        ...(a.requirePurposes ? { requirePurposes: a.requirePurposes } : {}),
        ...(a.regions ? { regions: a.regions } : {}),
        ...(a.delivery ? { delivery: a.delivery } : {}),
      }),
    ),
};
