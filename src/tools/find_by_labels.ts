import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "find_by_labels",
  access: "read",
  toolset: "people",
  op: "GET /labels",
  description:
    "Resources of any kind whose labels match a selector like team=growth,tier!=gold,owner,!legacy " +
    "(GET /labels). kind limits the kinds (comma list, e.g. audiences,destinations).",
  inputSchema: obj({ orgId: S.org, selector: S.str, kind: S.str }, ["selector"]),
  run: (a, c) => {
    const q = new URLSearchParams({ selector: str(a, "selector") });
    if (a.kind) q.set("kind", str(a, "kind"));
    return mgmt(c, `/labels?${q}&${orgQuery(orgOf(a, c))}`);
  },
};
