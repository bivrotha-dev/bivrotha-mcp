import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (MK-12). */
export const tool: Tool = {
  name: "get_group_preferences",
  access: "read",
  toolset: "people",
  op: "GET /profiles/preferences",
  description:
    "One group's stored preferences of a subject (a store, a brand, a business account). group * lists every group the subject has answers for.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      group: { type: "string", minLength: 1, maxLength: 256, description: "The group id, or *" },
      propertyId: S.property,
    },
    ["subject", "group"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        group: str(a, "group"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
    ),
};
