import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity (PF-118). */
export const tool: Tool = {
  name: "identity_debug",
  access: "read",
  toolset: "people",
  op: "GET /identity/debug",
  description:
    "The identity debugger for one person (GET /identity/debug): every id linked to the profile with the edge and rule behind it, each merge with the events it moved (its mergeId is what unmerge_identity takes), the identity conflicts and whether the profile is frozen. Read it before splitting a profile.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: { ...S.str, description: "Any id of the person" },
      property: S.property,
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/debug?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "property"),
      })}`,
    ),
};
