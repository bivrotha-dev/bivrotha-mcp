import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12); the undo of a deletion (OP-72). */
export const tool: Tool = {
  name: "events_restore",
  access: "write",
  toolset: "events",
  op: "POST /events/restore",
  // A dry run only counts; a real restore writes events back into the store.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Put the events of deletion ${String(a.deletionId)} back; profiles, audiences and rollups are ` +
    "rebuilt. Run with dryRun: true first to count.",
  description:
    "Undo an event delete within its 7 days (POST /events/restore): puts the events of one " +
    "deletion back with their ids and times, and the platform rebuilds usage, counters and " +
    "audiences. deletionId is what delete_events answered (or list_event_deletions lists). " +
    "Returns { restored, skipped, subjects }; events stored again under the same id or whose " +
    "subject was erased are skipped. dryRun: true counts only; a real restore needs the user's " +
    "confirmation (confirmationToken).",
  inputSchema: obj(
    { orgId: S.org, deletionId: S.uuid, dryRun: { type: "boolean" }, confirm: S.confirm },
    ["deletionId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/events/restore?${orgQuery(orgOf(a, c))}`,
      post({ deletionId: a.deletionId, ...(a.dryRun === true ? { dryRun: true } : {}) }),
    ),
};
