import { mgmt, obj, orgOf, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent and signing keys (docs/consent/verified-receipts.md). */
export const tool: Tool = {
  name: "put_consent_keys",
  access: "sensitive",
  toolset: "people",
  op: "PUT /consent/cmp-keys",
  idempotent: true,
  preview: (a) =>
    `Replace the consent signing keys of property ${String(a.propertyId)} with ${
      Array.isArray(a.keys) ? a.keys.length : 0
    } key(s): receipts the removed keys signed stop verifying new writes, and [] returns the property to the deployment key.`,
  description:
    "Replace a property's consent signing keys (the whole set; keys not listed are removed). Each key is an OKP / Ed25519 public JWK {kid, kty, crv, x} with optional use (cmp, api, any), notBefore, notAfter and label; at most 8; never a private key. For a rotation add the new kid, switch the consent platform, set notAfter on the old key, remove it later. 422 duplicate_kid, bad_key, no_active_key or kid_key_changed. Needs confirm: true and may require approval.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      keys: { type: "array", maxItems: 8, items: { type: "object" } },
      confirm: S.confirm,
    },
    ["propertyId", "keys"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/consent/cmp-keys",
      put({ orgId: orgOf(a, c), propertyId: str(a, "propertyId"), keys: a.keys }),
    ),
};
