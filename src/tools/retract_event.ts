import { edge, obj, opt, post, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: events (MK-68). */
export const tool: Tool = {
  name: "retract_event",
  access: "write",
  toolset: "events",
  output: OUT.retract_event,
  edge: true,
  destructive: true,
  preview: (a) =>
    `Retract ${Array.isArray(a.eventIds) ? `${a.eventIds.length} events` : `event ${String(a.eventId)}`} of the property: the money and counts leave every report and the id stays dead.`,
  description:
    "Retract events your property sent, with the edge credentials (DELETE /v1/events/{id}, or POST /v1/events/retract for a list of up to 100 ids). The money the event carried leaves revenue, lifetime value and attribution, the person's counters and audiences are rebuilt, and the id stays dead: sending it again answers retracted. replacedBy names the event that takes its place and reason (200 characters) is kept on the deletion record; with a list, reason applies to every id and replacedBy is not allowed. Idempotent: a retracted id answers retracted again, an id never stored answers retracted: false with its status, and an event the engine has not stored yet is a 409 event_pending (retry after Retry-After). Retracts are rate limited per property and per org.",
  inputSchema: obj({
    eventId: S.uuid,
    eventIds: {
      type: "array",
      items: S.uuid,
      minItems: 1,
      maxItems: 100,
      description: "Up to 100 ids to retract in one call (leave out eventId)",
    },
    replacedBy: { ...S.uuid, description: "The id of the event that takes this one's place" },
    reason: { type: "string", maxLength: 200, description: "Why; kept on the deletion record" },
  }),
  // async: a refusal is a rejected promise, as with every tool that calls the API
  run: async (a, c) => {
    const id = opt(a, "eventId");
    const reason = opt(a, "reason");
    if (a.eventIds !== undefined) {
      if (id || a.replacedBy)
        throw new Error("eventIds replaces eventId and replacedBy: send one form");
      return edge(
        c,
        "/v1/events/retract",
        post({ ids: a.eventIds, ...(reason ? { reason } : {}) }),
      );
    }
    if (!id) throw new Error("eventId or eventIds is required");
    const q = new URLSearchParams();
    if (opt(a, "replacedBy")) q.set("replacedBy", String(opt(a, "replacedBy")));
    if (reason) q.set("reason", reason);
    const qs = q.toString();
    return edge(c, `/v1/events/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`, {
      method: "DELETE",
    });
  },
};
