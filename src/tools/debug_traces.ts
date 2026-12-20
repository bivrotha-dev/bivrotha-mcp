import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: debugging (DX-75). */
export const tool: Tool = {
  name: "debug_traces",
  access: "read",
  toolset: "debug",
  op: "GET /debug/traces",
  description:
    "The live debugger's trace rows of the last 7 days, oldest first (GET /debug/traces): every " +
    "pipeline stage an event went through, each with stage, outcome and a detail object (notes, " +
    "purposes, reason code); never an event body or attribute value. Filter by propertyId, " +
    "subject, or eventId (the rows of one event; filtered here, so look back with a larger " +
    "limit). limit is 1 to 1000 (default 100).",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    subject: { ...S.str, description: "The subject id as sent on events" },
    eventId: { ...S.str, description: "Only the rows of this event" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: async (a, c) => {
    const eventId = opt(a, "eventId");
    const r = (await mgmt(
      c,
      `/debug/traces?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        subject: opt(a, "subject"),
        // an event's rows are few but spread over the window: read the most the route gives
        limit: eventId && a.limit === undefined ? "1000" : num(a, "limit"),
      })}`,
    )) as { traces?: { eventId?: string | null }[] };
    return eventId ? { ...r, traces: (r.traces ?? []).filter((t) => t.eventId === eventId) } : r;
  },
};
