import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "apply_interest_aliases",
  access: "write",
  toolset: "people",
  op: "POST /interests/aliases/apply",
  description:
    "Re-key the profiles' interests under the current aliases (POST /interests/aliases/apply): starts a job; read it with get_interest_alias_apply.",
  inputSchema: obj(
    {
      orgId: S.org,
    },
    [],
  ),
  run: (a, c) => mgmt(c, `/interests/aliases/apply?${orgQuery(orgOf(a, c))}`, { method: "POST" }),
};
