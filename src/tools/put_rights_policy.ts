import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. */
export const tool: Tool = {
  name: "put_rights_policy",
  access: "write",
  toolset: "people",
  idempotent: true,
  op: "PUT /consent/rights-policy",
  description:
    "Set the policy for rights requests that arrive from the org's app (PUT /consent/rights-policy): mode, autoAfterDays and contactUrl." +
    "409 when the mode does not fit the org (an all-private org cannot choose another mode).",
  inputSchema: obj(
    {
      orgId: S.org,
      mode: S.str,
      autoAfterDays: { type: "integer", minimum: 0 },
      contactUrl: { type: "string", format: "uri" },
    },
    ["mode"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(
      c,
      `/consent/rights-policy?${orgQuery(orgOf(a, c))}`,
      put({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
