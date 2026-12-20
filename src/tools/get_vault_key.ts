import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security (docs/security.md, Encryption and keys). Read only: saving or revoking a key is not an agent action. */
export const tool: Tool = {
  name: "get_vault_key",
  access: "read",
  toolset: "keys",
  op: "GET /security/vault-key",
  description:
    "The org's customer-managed vault key (Enterprise): status (none, active, unavailable, revoked), generation, key reference, the key service URLs, when it was saved and by whom, how many identifiers are sealed under it and what the vault last saw of the key service. Never the credential or any key material. `none` means the platform keyring seals the org's emails and phone numbers.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/security/vault-key?${orgQuery(orgOf(a, c))}`),
};
