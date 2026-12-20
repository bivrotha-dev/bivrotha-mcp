import { json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PF-73). */
export const tool: Tool = {
  name: "remove_preference_entries",
  access: "write",
  toolset: "people",
  op: "PATCH /profiles/preferences",
  description:
    "Remove values from list preferences of a subject without sending the whole list (PATCH). remove maps a key to the values to take out; a value that is not in the list is ignored. Remove from hidden_items to let an item be recommended again.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      remove: {
        type: "object",
        description: "key -> array of values to remove",
        additionalProperties: { type: "array", items: { type: "string" } },
      },
    },
    ["subject", "remove"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      { method: "PATCH", ...json({ remove: a.remove }) },
    ),
};
