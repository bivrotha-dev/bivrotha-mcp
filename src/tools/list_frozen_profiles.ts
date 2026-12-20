import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "list_frozen_profiles",
  access: "read",
  toolset: "people",
  op: "GET /identity/frozen",
  description:
    "Profiles that hold more identifiers than their cap (GET /identity/frozen, EV-80): profileId, subject, keys, keysByMethod, the cap that applies (the profile's own, else the rules' clusterCap, else 50), when it froze and whether a review kept it frozen (reviewedAt). A frozen profile takes no new keys and no merges (an alias call answers 409 identity_frozen); everything on it keeps working. reviewed=false lists those nobody has looked at. limit is 100 by default, at most 1000; pass nextCursor as cursor. review_identity decides one.",
  inputSchema: obj({
    orgId: S.org,
    reviewed: { type: "string", enum: ["true", "false"] },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: { type: "string", description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/frozen?${orgQuery(orgOf(a, c), {
        reviewed: opt(a, "reviewed"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: a.cursor === undefined ? undefined : String(a.cursor),
      })}`,
    ),
};
