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
    "purposes, reason code); never an event body or attribute value. Filters combine: propertyId, " +
    "subject, eventName (e.g. order_paid), outcome (note, ok, duplicate, quarantined, dropped), " +
    "stage (e.g. consent), reason (e.g. no_consent), requestId (the X-Request-Id of the write " +
    "that carried the events), from (inclusive) and to (exclusive) as ISO times, or eventId (the " +
    "rows of one event; filtered here, so look back with a larger limit). stage, outcome and " +
    "reason each work alone. sort is at (default, oldest first) or -at (newest first). limit is 1 " +
    "to 1000 (default 100); when older rows match, the answer's nextCursor is the cursor of the " +
    "next page. To see why an event was dropped: eventName + outcome dropped + sort -at.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    subject: { ...S.str, description: "The subject id as sent on events" },
    eventId: { ...S.str, description: "Only the rows of this event" },
    eventName: { ...S.str, description: "Only the events with this name, e.g. order_paid" },
    outcome: {
      type: "string",
      enum: ["note", "ok", "duplicate", "quarantined", "dropped"],
      description: "Only events that have a row with this outcome",
    },
    stage: { ...S.str, description: "Only events that have a row of this stage, e.g. consent" },
    reason: { ...S.str, description: "Only events that have a row with this reason code" },
    requestId: { ...S.str, description: "Only the events one write carried (its X-Request-Id)" },
    from: { ...S.str, description: "Rows at or after this ISO time or date" },
    to: { ...S.str, description: "Rows before this ISO time or date" },
    sort: { type: "string", enum: ["at", "-at"], description: "-at is newest first" },
    cursor: { ...S.str, description: "The nextCursor of the previous page" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: async (a, c) => {
    const eventId = opt(a, "eventId");
    const r = (await mgmt(
      c,
      `/debug/traces?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        subject: opt(a, "subject"),
        eventName: opt(a, "eventName"),
        outcome: opt(a, "outcome"),
        stage: opt(a, "stage"),
        reason: opt(a, "reason"),
        requestId: opt(a, "requestId"),
        from: opt(a, "from"),
        to: opt(a, "to"),
        sort: opt(a, "sort"),
        cursor: opt(a, "cursor"),
        // an event's rows are few but spread over the window: read the most the route gives
        limit: eventId && a.limit === undefined ? "1000" : num(a, "limit"),
      })}`,
    )) as { traces?: { eventId?: string | null }[] };
    return eventId ? { ...r, traces: (r.traces ?? []).filter((t) => t.eventId === eventId) } : r;
  },
};
