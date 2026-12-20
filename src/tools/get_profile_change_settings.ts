import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_profile_change_settings",
  access: "read",
  toolset: "people",
  op: "GET /profiles/change-settings",
  description:
    "The thresholds that decide which profile changes the change feed reports (GET /profiles/change-settings): interestThreshold, scoreDelta.",
  inputSchema: obj(
    {
      orgId: S.org,
    },
    [],
  ),
  run: (a, c) => mgmt(c, `/profiles/change-settings?${orgQuery(orgOf(a, c))}`),
};
