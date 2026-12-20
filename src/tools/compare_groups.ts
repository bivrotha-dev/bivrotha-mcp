import { mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-55). */
export const tool: Tool = {
  name: "compare_groups",
  access: "read",
  toolset: "analytics",
  op: "POST /analytics/groups/compare",
  description:
    "Two groups side by side (POST /analytics/groups/compare): for each of `a` and `b` (group ids, e.g. two partner communities of kind `community`) the named events of the group's members over from/to (at most 92 days), as `value` and `perMember`, with `diff` (ratio of a to b per member, and lift). measure count (default) or uniques. A side with fewer members than kMin (default and floor: the org's smallest group cohort) answers suppressed: true with no figures.",
  inputSchema: obj(
    {
      orgId: S.org,
      a: S.str,
      b: S.str,
      events: { ...strs, minItems: 1, maxItems: 10 },
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      measure: { enum: ["count", "uniques"] },
      kMin: { type: "integer", minimum: 2, maximum: 1000 },
    },
    ["a", "b", "events", "from", "to"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/analytics/groups/compare?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
