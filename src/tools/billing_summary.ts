import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "billing_summary",
  access: "read",
  description: "The org's plan, usage against its quota and the month-end forecast (GET /billing).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing?${orgQuery(orgOf(a, c))}`),
};
