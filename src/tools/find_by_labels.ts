import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "find_by_labels",
  access: "read",
  description:
    "Resources of any kind whose labels match a selector like team=growth,tier!=gold,owner,!legacy " +
    "(GET /labels). kind limits the kinds (comma list, e.g. flags,journeys).",
  inputSchema: obj({ orgId: S.org, selector: S.str, kind: S.str }, ["selector"]),
  run: (a, c) => {
    const q = new URLSearchParams({ selector: str(a, "selector") });
    if (a.kind) q.set("kind", str(a, "kind"));
    return mgmt(c, `/labels?${q}&${orgQuery(orgOf(a, c))}`);
  },
};
