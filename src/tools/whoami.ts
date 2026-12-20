import { mgmt, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "whoami",
  access: "read",
  toolset: "core",
  op: "GET /agents/me",
  description:
    "Who this token is: user, agent label, read-only and sandbox flags, the property and environment it is bound to, whether it redacts personal data, its requests-per-minute limit, the token's id, expiry (expiresAt) and allowedIps, and the orgs and roles it can use (orgs reached through a parent org's group are also listed in inheritedOrgs, each grant naming its parent in inheritedFrom). A token near expiresAt is replaced with POST /tokens/{id}/rotate (CLI: bivrotha tokens rotate). Call this first.",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/agents/me"),
};
