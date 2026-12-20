import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data marketplace (docs/guides/marketplace.md); preview. */
export const tool: Tool = {
  name: "license_export",
  access: "write",
  toolset: "config",
  op: "POST /licenses/{id}/exports",
  description:
    "Preview. Writes a licensed dataset (licensed_dataset) into one of the buyer's warehouse exports; only consented people, and rows are metered.",
  inputSchema: obj({ orgId: S.org, licenseId: S.uuid, exportId: S.uuid }, [
    "licenseId",
    "exportId",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/licenses/${enc(str(a, "licenseId"))}/exports?${orgQuery(orgOf(a, c))}`,
      post({ exportId: str(a, "exportId") }),
    ),
};
