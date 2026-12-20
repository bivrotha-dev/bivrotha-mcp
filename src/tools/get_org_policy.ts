import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security. */
export const tool: Tool = {
  name: "get_org_policy",
  access: "read",
  toolset: "config",
  op: "GET /security-policy",
  description:
    "The org's sign-in and credential policy (OP-97): requireMfa, sessionMaxHours, sessionIdleMinutes, ssoTokenPolicy, " +
    "allowedIps and the key and token lifetime caps. A dashboard session that breaks a rule answers 401 mfa_required, " +
    "session_expired or session_idle. Requiring SSO (password sign-in refused for the org's email domains, with a " +
    "break-glass owner) is `enforce` of GET /sso. Change the policy with PUT /security-policy (owners).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/security-policy?${orgQuery(orgOf(a, c))}`),
};
