import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent and signing keys (docs/consent/verified-receipts.md). */
export const tool: Tool = {
  name: "get_consent_keys",
  access: "read",
  toolset: "people",
  op: "GET /consent/cmp-keys",
  description:
    "A property's consent signing keys: the public Ed25519 keys that verify its consent platform's webhooks and receipts and signed consent writes. Each key has a status (active, not_yet_valid, expired); deploymentDefault is true when the property has none and the deployment key applies. Public keys only.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/consent/cmp-keys?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
};
