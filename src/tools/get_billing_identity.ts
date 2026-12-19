import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_billing_identity",
  access: "read",
  description:
    "The org this one pays through (shared billing identity), the payer and its billing group " +
    "(GET /billing/identity).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/identity?${orgQuery(orgOf(a, c))}`),
};
