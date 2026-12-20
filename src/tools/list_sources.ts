import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "list_sources",
  access: "read",
  toolset: "events",
  op: "GET /sources",
  description:
    "List the sources of an org or property: what sends events. kind server = a backend with a write key (prefix shown, never the secret); kind public = one shipped client (site, app, extension) with its own public key, allowed origins and app ids. `default` is each property's own public key.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) => mgmt(c, `/sources?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
