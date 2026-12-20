import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_interest_alias_apply",
  access: "read",
  toolset: "people",
  op: "GET /interests/aliases/apply/{jobId}",
  description: "The progress of an alias apply job (GET /interests/aliases/apply/{jobId}).",
  inputSchema: obj(
    {
      orgId: S.org,
      jobId: S.uuid,
    },
    ["jobId"],
  ),
  run: (a, c) =>
    mgmt(c, `/interests/aliases/apply/${enc(str(a, "jobId"))}?${orgQuery(orgOf(a, c))}`),
};
