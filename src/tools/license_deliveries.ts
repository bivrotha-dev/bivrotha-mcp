import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "license_deliveries",
  access: "read",
  toolset: "config",
  op: "GET /licenses/{id}/deliveries",
  description:
    "Preview. How a marketplace license is delivered (audience_sync, export, insight), its status (active, held, ended, removed) and the units sent.",
  inputSchema: obj({ orgId: S.org, licenseId: S.uuid }, ["licenseId"]),
  run: (a, c) =>
    mgmt(c, `/licenses/${enc(str(a, "licenseId"))}/deliveries?${orgQuery(orgOf(a, c))}`),
};
