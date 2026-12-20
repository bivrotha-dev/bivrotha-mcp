import { mgmt, obj, opt, orgOf, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "set_consent_settings",
  access: "write",
  toolset: "people",
  op: "PUT /consent/settings",
  idempotent: true,
  description:
    'Replace consent settings: cmp picks the org\'s consent platform adapter (catalog id from GET /api/v1/integrations; null = deployment default), regions replaces region policies. Each row may carry gpcRemoves and dntRemoves, the purposes a GPC or DNT signal removes where the row honours it (omitted = advertising, clean_room, research; security is refused with 422 security_is_necessary). For a row for the US, a US subdivision or a group with US subdivisions, gpcRemoves must hold those three and honorGpc must be true, else 422 gpc_removes_below_required naming the row, unless acknowledge: ["gpc_below_required"] is sent; any other region saves a smaller set and the answer carries warnings. Each row may also carry purposeBasis (CS-2), a map of analytics, personalization, recommendations or measurement to legitimate_interest or contract: an event for that purpose from the region is kept with no consent receipt unless the person denied it (PUT /consent/{subject} with deny is the objection); advertising, research, clean_room and messaging are refused with 422 basis_requires_consent, and the controller owns the lawful-basis assessment. With propertyId, cmpWithdrawal sets what a full withdrawal relayed by the CMP does (revoke, the default, or erase; a change that denies only some purposes never erases) and onRevoke what a revoke that does not erase does to the raw events already stored (keep, strip_purpose, or delete_if_no_purpose_left, which deletes events left with no purpose, permanently). dryRun: true writes nothing and returns the estimated impact; ifVersion refuses with 409 version_conflict when the settings moved on. Without propertyId, defaultScope (property or org) sets where an answer holds when a consent write names no scope. Needs property.manage and may require approval.',
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    cmp: { type: ["string", "null"], description: "CMP adapter id from the integration catalog" },
    regions: { type: "array", items: { type: "object" } },
    note: { type: "string", maxLength: 500, description: "Why; kept in the audit entry" },
    acknowledge: {
      type: "array",
      maxItems: 1,
      items: { enum: ["gpc_below_required"] },
      description:
        "Accept the guard rail of US rows: save a row that honours GPC for fewer purposes than advertising, clean_room and research (kept in the audit entry)",
    },
    ifVersion: {
      type: "integer",
      minimum: 0,
      description:
        "The version get_consent_settings returned; 409 version_conflict when it moved on",
    },
    dryRun: {
      type: "boolean",
      description:
        "Write nothing; answer with the estimated impact over the last 7 days of events (changedEvents, share, byCountry)",
    },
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
      `/consent/settings${a.dryRun ? "?dryRun=1" : ""}`,
      put({
        orgId: orgOf(a, c),
        ...(opt(a, "propertyId") ? { propertyId: opt(a, "propertyId") } : {}),
        ...("cmp" in a ? { cmp: a.cmp } : {}),
        ...(a.regions ? { regions: a.regions } : {}),
        ...(a.defaultScope ? { defaultScope: a.defaultScope } : {}),
        ...(a.cmpWithdrawal ? { cmpWithdrawal: a.cmpWithdrawal } : {}),
        ...(a.onRevoke ? { onRevoke: a.onRevoke } : {}),
        ...(Array.isArray(a.acknowledge) ? { acknowledge: a.acknowledge } : {}),
        ...(typeof a.note === "string" ? { note: a.note } : {}),
        ...(typeof a.ifVersion === "number" ? { ifVersion: a.ifVersion } : {}),
      }),
    ),
};
