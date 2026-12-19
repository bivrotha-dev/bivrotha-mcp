import { enc, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: audiences. */
export const tool: Tool = {
  name: "update_audience",
  access: "write",
  description: "Replace an audience's name, definition, purpose and k floor.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
    },
    ["id", "name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, ...body } = a;
    return mgmt(c, `/audiences/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
