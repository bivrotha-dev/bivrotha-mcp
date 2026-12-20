import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "get_rights_policy",
  access: "read",
  toolset: "people",
  op: "GET /consent/rights-policy",
  description:
    "The org's policy for rights requests that arrive from its own app (GET /consent/rights-policy): mode, autoAfterDays, contactUrl.",
  inputSchema: obj(
    {
      orgId: S.org,
    },
    [],
  ),
  run: (a, c) => mgmt(c, `/consent/rights-policy?${orgQuery(orgOf(a, c))}`),
};
