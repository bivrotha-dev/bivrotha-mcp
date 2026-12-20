import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (a link where a tenant creates a destination under its group). */
export const tool: Tool = {
  name: "connect_destination_session",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/connect-sessions",
  openWorld: true,
  preview: (a) =>
    `Create a single-use link where the tenant of group "${String(a.groupId)}" connects a destination.`,
  description:
    "Create a hosted connect link for a group (POST /destinations/connect-sessions): valid 15 minutes " +
    "and usable once. The tenant enters their own keys on the page, which creates the destination " +
    "under the group and sends them to returnUrl with destinationId added, so the keys never pass " +
    "through the caller. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      groupId: { type: "string", description: "The group the destination is created under" },
      returnUrl: { type: "string", description: "https URL the tenant goes to afterwards" },
      catalogIds: {
        type: "array",
        items: { type: "string" },
        description: "Catalog entries the page offers; omit for every destination",
      },
      confirm: S.confirm,
    },
    ["groupId", "returnUrl"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/connect-sessions?${orgQuery(orgOf(a, c))}`,
      post({
        groupId: str(a, "groupId"),
        returnUrl: str(a, "returnUrl"),
        ...(a.catalogIds ? { catalogIds: a.catalogIds } : {}),
      }),
    ),
};
