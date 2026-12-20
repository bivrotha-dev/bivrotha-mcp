import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent (docs/consent/network-scopes-on-your-banner.md). */
export const tool: Tool = {
  name: "consent_coverage",
  access: "read",
  toolset: "people",
  op: "GET /consent/coverage",
  description:
    "The consent scopes your enabled features need (network_contribution, personalization_network, network_linking, personalization_site), the ones any consent receipt of the last 30 days granted or denied, and `missing`: needed and never offered, so the banner cannot grant them. Add the custom category ids bv_network_contribution, bv_network_linking and bv_personalization_network to the banner to offer the network scopes.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, []),
  run: (a, c) =>
    mgmt(c, `/consent/coverage?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
