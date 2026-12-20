import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "list_wearers",
  access: "read",
  toolset: "people",
  op: "GET /profiles/wearers",
  description:
    "A person's wearers: named sub-profiles with their own sizes (a child, a partner, a pet), each with a confidence that decays with halfLifeDays. Pass wearer to read one.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      wearer: { type: "string", description: "One wearer's id (a-z, 0-9, _, -; at most 32)" },
      propertyId: S.property,
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/wearers?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        wearer: typeof a.wearer === "string" ? a.wearer : undefined,
        property: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
    ),
};
