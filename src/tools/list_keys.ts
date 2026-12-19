import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: keys. */
export const tool: Tool = {
  name: "list_keys",
  access: "read",
  description:
    "List server keys (bvk_) of an org or property: prefix, scopes, expiry, revocation. Secrets are never shown.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) => mgmt(c, `/keys?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
