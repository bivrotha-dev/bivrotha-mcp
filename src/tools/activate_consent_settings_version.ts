import { mgmt, obj, orgOf, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent region policies (docs/consent/regions-and-defaults.md). */
export const tool: Tool = {
  name: "activate_consent_settings_version",
  access: "write",
  toolset: "people",
  op: "POST /consent/settings/versions/{version}/activate",
  description:
    "Make a version of the consent region policies the live one: the live rows are replaced by those of the version and the change is recorded as a new version (restoredFrom). dryRun: true writes nothing and returns the estimated impact over the last 7 days of events. Needs property.manage and may require approval.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      version: { type: "integer", minimum: 1 },
      note: { type: "string", maxLength: 500 },
      ifVersion: { type: "integer", minimum: 0 },
      dryRun: { type: "boolean", description: "Estimate the impact; write nothing" },
    },
    ["version"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/settings/versions/${Number(a.version)}/activate${a.dryRun ? "?dryRun=1" : ""}`,
      post({
        orgId: orgOf(a, c),
        ...(typeof a.propertyId === "string" ? { propertyId: a.propertyId } : {}),
        ...(typeof a.note === "string" ? { note: a.note } : {}),
        ...(typeof a.ifVersion === "number" ? { ifVersion: a.ifVersion } : {}),
      }),
    ),
};
