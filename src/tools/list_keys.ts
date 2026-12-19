import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "list_keys",
  access: "read",
  toolset: "keys",
  op: "GET /keys",
  description:
    "List server keys (bvk_) of an org or property: prefix, scopes, expiry, revocation. Secrets are never shown.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) => mgmt(c, `/keys?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
