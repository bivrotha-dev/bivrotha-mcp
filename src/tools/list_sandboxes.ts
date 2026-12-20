import { mgmt, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (toolset config). */
export const tool: Tool = {
  name: "list_sandboxes",
  access: "read",
  toolset: "config",
  op: "GET /agents/sandboxes",
  description:
    "The agent sandbox orgs under an org (GET /agents/sandboxes; keys.manage there) and your own: " +
    "orgId, name, createdBy, createdAt, expiresAt, parentOrgId, propertyId, tokenId, legacy and " +
    "devLookups {used, limit} (each sandbox has its own non-production lookups). At most 25 sandboxes " +
    "are live per parent org (409 sandbox_limit past it). A sandbox is deleted when its token " +
    "expires or is revoked; legacy ones never expire and are removed with delete_sandbox.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => {
    const org = opt(a, "orgId") ?? c.orgId;
    return mgmt(c, `/agents/sandboxes${org ? `?orgId=${encodeURIComponent(org)}` : ""}`);
  },
};
