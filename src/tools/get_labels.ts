import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_labels",
  access: "read",
  toolset: "people",
  op: "GET /labels/{kind}/{id}",
  description:
    "Name, description and labels of one resource (GET /labels/{kind}/{id}; flags: id is <propertyId>/<key>).",
  inputSchema: obj({ orgId: S.org, kind: S.str, id: S.str }, ["kind", "id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/labels/${enc(str(a, "kind"))}/${str(a, "id").split("/").map(enc).join("/")}?${orgQuery(orgOf(a, c))}`,
    ),
};
