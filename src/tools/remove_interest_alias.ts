import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "remove_interest_alias",
  access: "write",
  toolset: "people",
  destructive: true,
  op: "DELETE /interests/aliases",
  description:
    "Remove one interest alias (DELETE /interests/aliases): the spelling `from` of a kind stops mapping to its canonical value." +
    "Profiles keep their keys until apply_interest_aliases runs.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: S.str,
      from: S.str,
    },
    ["kind", "from"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/interests/aliases?${orgQuery(orgOf(a, c), { kind: str(a, "kind"), from: str(a, "from") })}`,
      {
        method: "DELETE",
      },
    ),
};
