import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (MK-110). */
export const tool: Tool = {
  name: "list_identity_relations",
  access: "read",
  toolset: "people",
  op: "GET /identity/relations",
  description:
    "Relations that never merge (MK-110): pairs of people the org related by a kind (same_household, same_payment, same_device and same_address stop every merge that would join them). Security data: the call sends purpose=security. subject limits the list to one person; kind to one kind. Newest first, a page of limit (default 100, at most 1000) after cursor (the nextCursor of the page before); a relation past its expiresAt is left out.",
  inputSchema: obj({
    orgId: S.org,
    subject: { type: "string", description: "Only the relations of this person" },
    kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string", description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c), {
        purpose: "security",
        subject: opt(a, "subject"),
        kind: opt(a, "kind"),
        limit: num(a, "limit"),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
