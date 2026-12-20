import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_billing_identity",
  access: "read",
  toolset: "billing",
  op: "GET /billing/identity",
  description:
    "The org this one pays through (shared billing identity), the payer and its billing group " +
    "(GET /billing/identity).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/identity?${orgQuery(orgOf(a, c))}`),
};
