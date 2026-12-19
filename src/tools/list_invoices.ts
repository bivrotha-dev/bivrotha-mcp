import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_invoices",
  access: "read",
  description: "The org's invoices, newest first (GET /billing/invoices).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/invoices?${orgQuery(orgOf(a, c))}`),
};
