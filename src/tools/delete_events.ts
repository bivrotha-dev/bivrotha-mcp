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
    "only; a real deletion needs the user's confirmation (confirmationToken). A deletion by from/to " +
    "range covers at most 31 days (repeat it for the next range); the tool counts first with its own " +
    "dry run and sends that count as the API's confirm, so a count that changed in between is refused " +
    "(confirm_mismatch). When the org requires a second approver for events.delete (approvals on), the " +
    "answer is approvalRequired with the approvalId to get approved; call again with the same " +
    "arguments once another member approved it.",
  inputSchema: obj({
    orgId: S.org,
    eventId: S.uuid,
    subject: S.str,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    propertyId: S.property,
    eventName: S.str,
    source: S.str,
    importId: { type: "string", format: "uuid", description: "Only the events one import run stored (its id); stands alone" },
    dryRun: { type: "boolean" },
    confirm: S.confirm,
  }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const sel = eventSelector(a);
    const del = (extra: Record<string, string | undefined>) =>
      mgmt(c, `/events?${orgQuery(org, { ...sel, ...extra })}`, { method: "DELETE" });
    if (a.dryRun || sel.eventId || sel.subject || sel.importId) return del({ dryRun: a.dryRun ? "1" : undefined });
    // CS-73: a delete by range carries the count of a dry run over the same selector (`confirm`).
    const { matched } = (await del({ dryRun: "1" })) as { matched?: number };
    return del({ confirm: String(matched ?? 0) });
  },
};
