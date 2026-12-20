import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests (DX-75). */
export const tool: Tool = {
  name: "get_dsr",
  access: "read",
  toolset: "people",
  op: "GET /dsr/{id}",
  description:
    "One data subject request (GET /dsr/{id}): status, statutory deadline, signed evidence when " +
    "it is complete and, for an access request, the export. A grouped case answers with its " +
    "requests inside. The person's ids stay out of the answer.",
  inputSchema: obj({ orgId: S.org, id: { ...S.uuid, description: "The request or case id" } }, [
    "id",
  ]),
  run: (a, c) => mgmt(c, `/dsr/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`),
};
