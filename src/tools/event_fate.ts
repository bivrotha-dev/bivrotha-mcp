import { edge, enc, obj, opt, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "event_fate",
  access: "read",
  toolset: "debug",
  output: OUT.event_fate,
  edge: true,
  description:
    "Did it arrive, from the edge: one event's fate (accepted, quarantined with a reason, dropped for consent) by eventId, or the newest events of the property filtered by status, subject and W3C trace id. A fate carries traceId and parentSpanId when the sender gave a traceparent. With eventId, waitMs (100 to 10000) holds the answer until the event leaves queued or the time is up.",
  inputSchema: obj({
    eventId: S.str,
    waitMs: { type: "integer", minimum: 100, maximum: 10000 },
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
    if (id) {
      const wait = a.waitMs !== undefined ? `?waitMs=${a.waitMs}` : "";
      return edge(c, `/v1/events/${enc(id)}${wait}`);
    }
    const q = new URLSearchParams();
    for (const k of ["status", "subject", "traceId"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    if (a.limit !== undefined) q.set("limit", String(a.limit));
    return edge(c, `/v1/events${q.size ? `?${q}` : ""}`);
  },
};
