import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "delete_wearer",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /profiles/wearers",
  description:
    "Remove one wearer of a person; the other wearers stay. 404 when the person has no wearer with this id.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      wearer: { type: "string", description: "The wearer's id" },
      propertyId: S.property,
    },
    ["subject", "wearer"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/wearers?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        wearer: str(a, "wearer"),
        property: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
      { method: "DELETE" },
    ),
};
