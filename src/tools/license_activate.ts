import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "license_activate",
  access: "write",
  toolset: "config",
  op: "POST /licenses/{id}/activate",
  description:
    "Preview. Syncs a licensed audience (audience_product) to one of the buyer's destinations. Only people with a verified receipt for every permitted purpose are sent; each is a metered unit. Asking twice is one delivery.",
  inputSchema: obj({ orgId: S.org, licenseId: S.uuid, destinationId: S.uuid }, [
    "licenseId",
    "destinationId",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/licenses/${enc(str(a, "licenseId"))}/activate?${orgQuery(orgOf(a, c))}`,
      post({ destinationId: str(a, "destinationId") }),
    ),
};
