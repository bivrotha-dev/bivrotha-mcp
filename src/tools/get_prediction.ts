import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "get_prediction",
  access: "read",
  toolset: "people",
  op: "GET /predictions/{name}",
  description:
    "One active predictive model (GET /predictions/{name}): its spec, model card and drift. An unknown or retired name is 404. update_prediction edits the spec.",
  inputSchema: obj({ orgId: S.org, name: { ...S.str, description: "The model's name" } }, ["name"]),
  run: (a, c) => mgmt(c, `/predictions/${enc(str(a, "name"))}?${orgQuery(orgOf(a, c))}`),
};
