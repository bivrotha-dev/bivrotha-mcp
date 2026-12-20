import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12); the undo of a deletion (OP-72). */
export const tool: Tool = {
  name: "list_event_deletions",
  access: "read",
  toolset: "events",
  op: "GET /events/deletions",
  description:
    "The event deletions that can still be undone (GET /events/deletions), newest first: " +
    "deletionId, what was asked (selector), who, how many events and subjects the 7-day undo copy " +
    "holds and restorableUntil. Pass a deletionId to events_restore.",
  inputSchema: obj({ orgId: S.org, limit: { type: "integer", minimum: 1, maximum: 200 } }),
  run: (a, c) =>
    mgmt(
      c,
      `/events/deletions?${orgQuery(orgOf(a, c), { limit: a.limit === undefined ? undefined : String(a.limit) })}`,
    ),
};
