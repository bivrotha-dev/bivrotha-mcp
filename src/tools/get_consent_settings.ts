import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "get_consent_settings",
  access: "read",
  toolset: "people",
  op: "GET /consent/settings",
  description:
    "Consent settings of the org (or one property): region policies and the consent platform (cmp) whose webhook shape POST /v1/consent/webhook decodes for this org.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) =>
    mgmt(c, `/consent/settings?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
