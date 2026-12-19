import { edge, obj, opt, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: events. */
export const tool: Tool = {
  name: "list_events",
  access: "read",
  edge: true,
  description:
    "Events of the property in any lane, newest first, from the edge: filter by status, subject, eventName, reason prefix (for example schema: or policy:), source name (default, property-key or a named source) and a from/to time range. Pass nextCursor back as cursor for the next page.",
  inputSchema: obj({
    status: {
      type: "string",
      enum: ["queued", "processed", "stored", "quarantined", "failed", "test", "anonymous"],
    },
    subject: S.str,
    eventName: S.str,
    reason: { type: "string", description: "Prefix of the fate's reason, e.g. schema:" },
    source: { type: "string", description: "A source name: default, property-key or the name of a named source" },
    from: { type: "string", description: "RFC 3339 time, inclusive" },
    to: { type: "string", description: "RFC 3339 time, exclusive" },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 500 },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["status", "subject", "eventName", "reason", "source", "from", "to", "cursor"])
      if (opt(a, k)) q.set(k, opt(a, k) as string);
    if (a.limit !== undefined) q.set("limit", String(a.limit));
    return edge(c, `/v1/events${q.size ? `?${q}` : ""}`);
  },
};
