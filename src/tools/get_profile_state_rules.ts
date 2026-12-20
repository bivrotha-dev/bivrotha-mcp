import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_profile_state_rules",
  access: "read",
  toolset: "people",
  op: "GET /profiles/state-rules",
  description:
    "The rules behind a profile's intent (browse, research, compare, purchase_ready) and " +
    "lifecycle (new, returning, engaged, lapsing) (GET /profiles/state-rules): the window, the " +
    "events that mean purchase-ready, compare or research, the idle limit and the session " +
    "thresholds, with every default filled in. `source` says whose they are: the property's " +
    "own, the org's, or the published defaults. Pass property for one property of the org.",
  inputSchema: obj({ orgId: S.org, property: S.property }),
  run: (a, c) =>
    mgmt(c, `/profiles/state-rules?${orgQuery(orgOf(a, c), { property: opt(a, "property") })}`),
};
