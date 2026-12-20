import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "dsr_jurisdictions",
  access: "read",
  toolset: "people",
  op: "GET /dsr/jurisdictions",
  description:
    "The jurisdictions a data subject request can name (GET /dsr/jurisdictions): code, deadline and extension rules.",
  inputSchema: obj(
    {
      orgId: S.org,
    },
    [],
  ),
  run: (a, c) => mgmt(c, `/dsr/jurisdictions?${orgQuery(orgOf(a, c))}`),
};
