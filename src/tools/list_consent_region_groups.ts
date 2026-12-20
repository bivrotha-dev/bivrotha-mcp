import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "list_consent_region_groups",
  access: "read",
  toolset: "people",
  op: "GET /consent/region-groups",
  description:
    "The region groups a consent region policy row may name: the built-in ones (EU, EEA, UK, US_OPT_OUT_STATES, with members) and the org's own, each with the policy rows that use it (usedBy). euIncludesEea is true until 2027-06-30: a row for EU also matches Iceland, Liechtenstein and Norway.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/consent/region-groups?${orgQuery(orgOf(a, c))}`),
};
