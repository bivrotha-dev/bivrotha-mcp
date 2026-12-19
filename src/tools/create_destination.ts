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
      groupId: {
        type: "string",
        description:
          "Make it a destination of this group: it receives only events of the group or of its members, and the group cannot change later",
      },
      groupMatch: {
        type: "string",
        enum: ["event", "member", "either"],
        description:
          "With groupId: event (the event names the group), member (the subject is a member) or either (default)",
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
        ...(a.events ? { events: a.events } : {}),
        ...(a.eventMap ? { eventMap: a.eventMap } : {}),
        ...(a.propertyIds ? { propertyIds: a.propertyIds } : {}),
        ...(a.environments ? { environments: a.environments } : {}),
        ...(a.filter ? { filter: a.filter } : {}),
        ...(a.captureBodies ? { captureBodies: a.captureBodies } : {}),
        ...(a.maxAttempts !== undefined ? { maxAttempts: a.maxAttempts } : {}),
        ...(a.maxAgeHours !== undefined ? { maxAgeHours: a.maxAgeHours } : {}),
        ...(a.groupId ? { groupId: a.groupId } : {}),
        ...(a.groupMatch ? { groupMatch: a.groupMatch } : {}),
      }),
    ),
};
