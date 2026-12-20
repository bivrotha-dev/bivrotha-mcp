import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "audience_overlap",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/overlap",
  description:
    "How much 2 to 10 audiences overlap: each size, every pair (intersection, shareOfA, shareOfB, jaccard) and the union. All numbers follow one k floor: under it a number is null (belowKMin), the rest are rounded down to a k/5 step; all-first_party sets are exact.",
  inputSchema: obj(
    {
      orgId: S.org,
      ids: { type: "array", items: { type: "string", format: "uuid" }, minItems: 2, maxItems: 10 },
    },
    ["ids"],
  ),
  run: (a, c) => mgmt(c, `/audiences/overlap?${orgQuery(orgOf(a, c))}`, post({ ids: a.ids })),
};
