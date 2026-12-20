import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "list_identity_conflicts",
  access: "read",
  toolset: "people",
  op: "GET /identity/conflicts",
  description:
    "Merges the org's identity rules refused, newest first (GET /identity/conflicts, EV-83): conflictId, when, the reason in words and its stable reasonCode (second_account, different_accounts, limit_reached, shared_device, conflict), the method of the refused merge, the rulesVersion that decided, the subject and the org's profiles it would have joined. since defaults to the last 90 days (RFC 3339 or a date); reason filters (second_account also lists shared_device); limit is 100 by default, at most 1000; pass nextCursor as cursor for the next page. Use it to see why two ids did not merge; list_frozen_profiles shows profiles that hit their key cap.",
  inputSchema: obj({
    orgId: S.org,
    since: { type: "string", description: "Conflicts at or after this time (RFC 3339 or a date)" },
    reason: {
      type: "string",
      enum: ["second_account", "different_accounts", "limit_reached", "shared_device", "conflict"],
    },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string", description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/conflicts?${orgQuery(orgOf(a, c), {
        since: opt(a, "since"),
        reason: opt(a, "reason"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: a.cursor === undefined ? undefined : String(a.cursor),
      })}`,
    ),
};
