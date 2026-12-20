import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "billing_summary",
  access: "read",
  toolset: "billing",
  op: "GET /billing",
  description: "The org's plan, usage against its quota and the month-end forecast (GET /billing).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing?${orgQuery(orgOf(a, c))}`),
};
