import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "listing_licenses",
  access: "read",
  toolset: "config",
  op: "GET /listings/{id}/licenses",
  description:
    "Preview. Provider view: who licensed one of your marketplace listings, until when and the units delivered.",
  inputSchema: obj({ orgId: S.org, listingId: S.uuid }, ["listingId"]),
  run: (a, c) => mgmt(c, `/listings/${enc(str(a, "listingId"))}/licenses?${orgQuery(orgOf(a, c))}`),
};
