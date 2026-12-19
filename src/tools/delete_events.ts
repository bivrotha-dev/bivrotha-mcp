import { eventSelector, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12). */
export const tool: Tool = {
  name: "delete_events",
  access: "write",
  toolset: "events",
  op: "DELETE /events",
  destructive: true,
  // A dry run only counts; a real deletion cannot be undone.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Delete stored events matching ${JSON.stringify(eventSelector(a))} for good; ` +
    "profiles, audiences and rollups are recomputed. Run with dryRun: true first to count.",
  description:
    "Delete stored events by eventId, subject (any identifier: every key of the person is " +
    "covered) or a from/to range, narrowed by propertyId, eventName and source (the name of the source that sent the events, with from/to or subject: the clean-up of a bad deploy). dryRun: true counts " +
    "only; a real deletion needs the user's confirmation (confirmationToken).",
  inputSchema: obj({
    orgId: S.org,
    eventId: S.uuid,
    subject: S.str,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    propertyId: S.property,
    eventName: S.str,
    source: S.str,
    dryRun: { type: "boolean" },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c), { ...eventSelector(a), dryRun: a.dryRun ? "1" : undefined });
    return mgmt(c, `/events?${q}`, { method: "DELETE" });
  },
};
