import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-20). */
export const tool: Tool = {
  name: "restore_property",
  access: "write",
  toolset: "config",
  op: "POST /properties/{id}/restore",
  description:
    "Bring a deleted property back within its 30 days (they answer GET /properties?deleted=1). Its data, schemas and settings return; its API keys stay revoked, so issue new ones. 409 restore_window_passed once the 30 days are over or the data is purged (the signed deletion record remains); 409 property_not_deleted for a live property.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/restore?${orgQuery(orgOf(a, c))}`,
      post({}),
    ),
};
