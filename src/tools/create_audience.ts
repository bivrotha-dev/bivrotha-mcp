import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "create_audience",
  access: "write",
  description:
    "Create an audience from a definition ({version:2, root}; GET /audiences/schema is its JSON Schema). Windows are in days (window_days, within_days) or exact seconds (window_secs, within_secs, 60 s to 31 days). A rule true for everyone or no one is refused. Prefer draft_audience when a human should review it.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
      unit: { enum: ["person", "group"] },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      activationRole: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    },
    ["name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
