import { mgmt, obj, opt, orgOf, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "set_consent_settings",
  access: "write",
  description:
    "Replace consent settings: cmp picks the org's consent platform adapter (catalog id from GET /api/v1/integrations; null = deployment default), regions replaces region policies. With propertyId, cmpWithdrawal sets what a full withdrawal relayed by the CMP does (revoke, the default, or erase; a change that denies only some purposes never erases) and onRevoke what a revoke that does not erase does to the raw events already stored (keep, strip_purpose, or delete_if_no_purpose_left, which deletes events left with no purpose, permanently). Without propertyId, defaultScope (property or org) sets where an answer holds when a consent write names no scope. Needs property.manage and may require approval.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    cmp: { type: ["string", "null"], description: "CMP adapter id from the integration catalog" },
    regions: { type: "array", items: { type: "object" } },
    defaultScope: {
      enum: ["property", "org"],
      description: "Org-wide only: where an answer holds when a consent write names no scope",
    },
    cmpWithdrawal: {
      enum: ["revoke", "erase"],
      description: "Per property: what a full withdrawal relayed by the CMP does",
    },
    onRevoke: {
      enum: ["keep", "strip_purpose", "delete_if_no_purpose_left"],
      description: "Per property: what a revoke that does not erase does to stored raw events",
    },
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
        ...(a.defaultScope ? { defaultScope: a.defaultScope } : {}),
        ...(a.cmpWithdrawal ? { cmpWithdrawal: a.cmpWithdrawal } : {}),
        ...(a.onRevoke ? { onRevoke: a.onRevoke } : {}),
      }),
    ),
};
