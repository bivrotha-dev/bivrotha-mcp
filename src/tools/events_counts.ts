import { edge, obj, opt } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "events_counts",
  access: "read",
  toolset: "events",
  op: "GET /v1/events/counts",
  edge: true,
  description:
    "How many events the edge accepted in a window, by status (queued, processed, stored, quarantined, failed, test, anonymous, dropped) and by hour or day, from the edge. Compare it with what you sent to find a gap after an incident: take the hour that differs and list it with list_events or look the ids up with get_event_fates. The window is at most 31 days; to defaults to now, from to 24 hours before to. Counts of days older than the receipt period have day resolution only.",
  inputSchema: obj({
    from: { type: "string", description: "RFC 3339 time, inclusive" },
    to: { type: "string", description: "RFC 3339 time, exclusive" },
    fromId: {
      type: "string",
      description: "An event id (UUIDv7) whose time starts the window, instead of from",
    },
    toId: {
      type: "string",
      description: "An event id (UUIDv7) whose time ends the window, instead of to",
    },
    bucket: { type: "string", enum: ["hour", "day"] },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    for (const k of ["from", "to", "fromId", "toId", "bucket"])
      if (opt(a, k)) q.set(k, opt(a, k) as string);
    return edge(c, `/v1/events/counts${q.size ? `?${q}` : ""}`);
  },
};
