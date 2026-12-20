import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "profile_change_settings",
  access: "read",
  toolset: "people",
  op: "GET /profiles/changes/settings",
  description:
    "What makes the profile change feed record a change (GET /profiles/changes/settings): " +
    "interestThreshold, the org's score_moved rule (scoreMoveMode, scoreDelta, scorePercentileDelta) " +
    "and `models`, the per-model rules `{<model>: {scoreDelta, bands}}`. With bands a score_moved " +
    "change is also recorded when the score crosses a cut and names fromBand and toBand. A person's " +
    "first score is always recorded. `interestRules` are thresholds by node-id prefix (the longest " +
    "prefix wins; a null threshold never records the node), `scoreDeltas` the per-model delta, " +
    "`kindsDisabled` the change kinds not recorded at all (interest_dropped, interest_crossed, ...) " +
    "and `kinds` every kind with its state. Change them with set_profile_change_settings.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/profiles/changes/settings?${orgQuery(orgOf(a, c))}`),
};
