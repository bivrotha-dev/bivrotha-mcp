import { json, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue, exclusion, replacing (EV-10, EV-12, MK-104, EV-101). */
export const tool: Tool = {
  name: "replace_event",
  access: "write",
  toolset: "events",
  op: "PUT /events/{eventId}",
  description:
    "Correct one stored event in place, under the same id (PUT /events/{eventId}). Send the whole " +
    "corrected event: propertyId, eventName, subject and attributes, and optionally occurredAt and " +
    "purposes. The stored event is taken away and this one stored in its place, so counters, hourly " +
    "rollups, audiences and memberships behave as if the corrected event had arrived first; refunds " +
    "stay attached, and one that no longer fits the corrected revenue is rejected. A destination with " +
    "lifecycleEvents on is sent an event_corrected record (ids and names, never attributes). The " +
    "answer is 202 with status replaced; the swap finishes in the engine moments later. Sending the " +
    "same correction again changes nothing. 409 no_property_key when the property has no server key.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventId: S.uuid,
      propertyId: S.property,
      eventName: S.str,
      subject: {
        type: "object",
        description: 'The envelope subject, e.g. { "propertyIdScoped": "user_42" }',
      },
      attributes: {
        type: "object",
        description: "The corrected attributes (replaces the stored ones)",
      },
      occurredAt: { type: "string", format: "date-time" },
      purposes: { type: "array", items: { type: "string" }, description: "e.g. PURPOSE_ANALYTICS" },
    },
    ["eventId", "propertyId", "eventName", "subject"],
  ),
  run: (a, c) => {
    const id = opt(a, "eventId");
    if (!id) throw new Error("eventId is required");
    const body = {
      propertyId: a.propertyId,
      eventName: a.eventName,
      subject: a.subject,
      attributes: a.attributes ?? {},
      ...(a.occurredAt ? { occurredAt: a.occurredAt } : {}),
      ...(a.purposes ? { purposes: a.purposes } : {}),
    };
    return mgmt(c, `/events/${encodeURIComponent(id)}?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
