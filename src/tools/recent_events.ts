import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "recent_events",
  access: "read",
  toolset: "debug",
  op: "GET /agents/events",
  description:
    "Recent accepted events (with purposes, attribute names and `warnings`: the engine's notes, such as an aspect value it coerced or did not store, never values) and rejected ones (with reason) for an org, newest first. Filter by property, event name, subject or event id.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    event: S.str,
    subject: S.str,
    eventId: S.str,
    minutes: { type: "integer", minimum: 1, maximum: 1440 },
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/agents/events?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        event: opt(a, "event"),
        subject: opt(a, "subject"),
        eventId: opt(a, "eventId"),
        minutes: a.minutes === undefined ? undefined : String(a.minutes),
        limit: a.limit === undefined ? undefined : String(a.limit),
      })}`,
    ),
};
