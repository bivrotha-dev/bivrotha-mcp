import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "list_identity_kinds",
  access: "read",
  toolset: "people",
  op: "GET /identity/kinds",
  description:
    "The org's own identifier kinds (MK-56): name, mayMerge, verifiedOnly, limitPerProfile and normalize. Events may carry these kinds in subject.identifiers from a server, besides the built-in ones.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/identity/kinds?${orgQuery(orgOf(a, c))}`),
};
