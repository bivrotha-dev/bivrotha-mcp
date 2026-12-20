import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties. */
export const tool: Tool = {
  name: "property_groups_list",
  access: "read",
  toolset: "config",
  op: "GET /property-groups",
  description:
    "List the org's property groups (GET /property-groups): each is a named label selector over properties " +
    "(`brand=acme`), so its members follow the labels. Shows the selector, whether it isolates profiles (an identity " +
    "space: the same person on two groups is two profiles) and how many properties match now. A member, invitation, " +
    "service account or SCIM mapping limited with propertyGroupId reaches only that group's properties.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/property-groups?${orgQuery(orgOf(a, c))}`),
};
