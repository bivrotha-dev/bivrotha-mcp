import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (MK-110). */
export const tool: Tool = {
  name: "list_identity_relations",
  access: "read",
  toolset: "people",
  op: "GET /identity/relations",
  description:
    "Relations that never merge (MK-110): pairs of people the org related by a kind (same_household, same_payment, same_device and same_address stop every merge that would join them). Security data: the call sends purpose=security. subject limits the list to one person; kind to one kind. Newest first, at most 1000.",
  inputSchema: obj({
    orgId: S.org,
    subject: { type: "string", description: "Only the relations of this person" },
    kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/relations?${orgQuery(orgOf(a, c), {
        purpose: "security",
        subject: opt(a, "subject"),
        kind: opt(a, "kind"),
      })}`,
    ),
};
