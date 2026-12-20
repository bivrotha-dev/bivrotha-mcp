import { enc, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "update_audience",
  access: "write",
  toolset: "audiences",
  op: "PUT /audiences/{id}",
  description:
    "Replace an audience's name, definition, purpose and k floor. Windows are in days or exact seconds (window_secs, within_secs); see create_audience (it lists the valid preference keys; an unknown one is a 422).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
      unit: { enum: ["person", "group"] },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      activationRole: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    },
    ["id", "name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, ...body } = a;
    return mgmt(c, `/audiences/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
