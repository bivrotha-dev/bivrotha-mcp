import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "license_insight",
  access: "read",
  toolset: "config",
  op: "GET /licenses/{id}/insight",
  description:
    "Preview. Reads the aggregates of a licensed insight; size is null while the audience has fewer than minCohort members. One read is one metered unit.",
  inputSchema: obj({ orgId: S.org, licenseId: S.uuid }, ["licenseId"]),
  run: (a, c) => mgmt(c, `/licenses/${enc(str(a, "licenseId"))}/insight?${orgQuery(orgOf(a, c))}`),
};
