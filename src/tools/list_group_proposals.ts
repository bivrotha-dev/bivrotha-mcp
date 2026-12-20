import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "list_group_proposals",
  access: "read",
  toolset: "people",
  op: "GET /profiles/groups/proposals",
  description:
    "List groups proposed from people who share a postal address or a payment fingerprint (households), " +
    "oldest first. Each proposal has id, kind, basis (postal_address or payment_instrument), the members' " +
    "subjects and status; the shared value is never returned. Empty until the organization turns " +
    "groupProposals.household.enabled on (PUT /orgs/{id}/settings). Nothing is a group until " +
    "decide_group_proposal accepts it. status is proposed (default), accepted, dismissed or all. " +
    "Page with cursor = nextCursor.",
  inputSchema: obj({
    orgId: S.org,
    kind: { type: "string", description: "Only proposals of this group kind, e.g. household" },
    status: {
      type: "string",
      enum: ["proposed", "accepted", "dismissed", "all"],
      description: "Default proposed",
    },
    limit: { type: "integer", minimum: 1, maximum: 200 },
    cursor: { type: "string", description: "nextCursor from the last page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/groups/proposals?${orgQuery(orgOf(a, c), {
        kind: opt(a, "kind"),
        status: opt(a, "status"),
        limit: num(a, "limit"),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
