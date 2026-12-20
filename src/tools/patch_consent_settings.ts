import { mgmt, obj, orgOf, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "patch_consent_settings",
  access: "write",
  toolset: "people",
  op: "PATCH /consent/settings",
  description:
    'Add, replace or remove single region policy rows of the org (or one property) without touching the others: upsert is a list of rows (region, mode, defaultPurposes, honorGpc, honorDnt, gpcRemoves, dntRemoves, verifyConsentRef, ageOfConsent (12 to 18; null = the built-in table); at most 50), remove a list of regions (404 region_not_found when one has no row). Each row may carry gpcRemoves and dntRemoves, the purposes a GPC or DNT signal removes where the row honours it (omitted = advertising, clean_room, research; security is refused with 422 security_is_necessary). For a row for the US, a US subdivision or a group with US subdivisions, gpcRemoves must hold those three and honorGpc must be true, else 422 gpc_removes_below_required naming the row, unless acknowledge: ["gpc_below_required"] is sent; any other region saves a smaller set and the answer carries warnings. Each row may also carry purposeBasis (CS-2), a map of analytics, personalization, recommendations or measurement to legitimate_interest or contract: an event for that purpose from the region is kept with no consent receipt unless the person denied it (PUT /consent/{subject} with deny is the objection); advertising, research, clean_room and messaging are refused with 422 basis_requires_consent, and the controller owns the lawful-basis assessment. One transaction; records a version. dryRun: true writes nothing and returns the estimated impact over the last 7 days of events (changedEvents, share, byCountry). ifVersion (from get_consent_settings) refuses with 409 version_conflict when the settings moved on. Needs property.manage and may require approval.',
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    upsert: { type: "array", maxItems: 50, items: { type: "object" } },
    remove: { type: "array", maxItems: 50, items: { type: "string" } },
    note: { type: "string", maxLength: 500 },
    acknowledge: {
      type: "array",
      maxItems: 1,
      items: { enum: ["gpc_below_required"] },
      description:
        "Accept the guard rail of US rows: save a row that honours GPC for fewer purposes than advertising, clean_room and research (kept in the audit entry)",
    },
    ifVersion: { type: "integer", minimum: 0 },
    dryRun: { type: "boolean", description: "Estimate the impact; write nothing" },
  }),
  run: (a, c) =>
    mgmt(c, `/consent/settings${a.dryRun ? "?dryRun=1" : ""}`, {
      method: "PATCH",
      body: JSON.stringify({
        orgId: orgOf(a, c),
        ...(typeof a.propertyId === "string" ? { propertyId: a.propertyId } : {}),
        ...(a.upsert ? { upsert: a.upsert } : {}),
        ...(a.remove ? { remove: a.remove } : {}),
        ...(Array.isArray(a.acknowledge) ? { acknowledge: a.acknowledge } : {}),
        ...(typeof a.note === "string" ? { note: a.note } : {}),
        ...(typeof a.ifVersion === "number" ? { ifVersion: a.ifVersion } : {}),
      }),
    }),
};
