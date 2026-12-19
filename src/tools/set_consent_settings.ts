import { mgmt, obj, opt, orgOf, put, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "set_consent_settings",
  access: "write",
  description:
    "Replace consent settings: cmp picks the org's consent platform adapter (catalog id from GET /api/v1/integrations; null = deployment default), regions replaces region policies. Needs property.manage and may require approval.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    cmp: { type: ["string", "null"], description: "CMP adapter id from the integration catalog" },
    regions: { type: "array", items: { type: "object" } },
  }),
  run: (a, c) =>
    mgmt(
      c,
      "/consent/settings",
      put({
        orgId: orgOf(a, c),
        ...(opt(a, "propertyId") ? { propertyId: opt(a, "propertyId") } : {}),
        ...("cmp" in a ? { cmp: a.cmp } : {}),
        ...(a.regions ? { regions: a.regions } : {}),
      }),
    ),
};
