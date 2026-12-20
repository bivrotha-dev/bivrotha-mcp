import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-98). */
export const tool: Tool = {
  name: "get_attribution_settings",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/attribution/settings",
  description:
    "The organisation's channel rules and referral-code parameters (GET /analytics/attribution/settings). A channel rule names the channel a marketing touch reports under when it meets the conditions of `when` (source, medium, referrerHost with sub-domains, code `any` or a list); the first rule that matches wins and a touch no rule matches keeps its stored channel. Rules apply when a report is read, so they also regroup past touches. codeParams are the URL parameters and event attributes a referral code is read from, in order (default ref, referral_code, partner, via).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/analytics/attribution/settings?${orgQuery(orgOf(a, c))}`),
};
