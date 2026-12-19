import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: audiences. */
export const tool: Tool = {
  name: "create_audience",
  access: "write",
  description:
    "Create an audience from a definition. Prefer draft_audience when a human should review it.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
    },
    ["name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
