import { edge, enc, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "event_fate",
  access: "read",
  edge: true,
  description:
    "Did it arrive, from the edge: one event's fate (accepted, quarantined with a reason, dropped for consent) by eventId, or the newest events of the property filtered by status, subject and W3C trace id. A fate carries traceId and parentSpanId when the sender gave a traceparent.",
  inputSchema: obj({
    eventId: S.str,
    status: {
      type: "string",
      enum: ["queued", "processed", "stored", "quarantined", "failed", "test", "anonymous"],
    },
    subject: S.str,
    traceId: { type: "string", pattern: "^[0-9a-fA-F]{32}$" },
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) => {
    const id = opt(a, "eventId");
    if (id) return edge(c, `/v1/events/${enc(id)}`);
    const q = new URLSearchParams();
    for (const k of ["status", "subject", "traceId"]) if (opt(a, k)) q.set(k, opt(a, k)!);
    if (a.limit !== undefined) q.set("limit", String(a.limit));
    return edge(c, `/v1/events${q.size ? `?${q}` : ""}`);
  },
};
