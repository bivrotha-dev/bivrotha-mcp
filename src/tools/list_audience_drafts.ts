import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audience_drafts",
  access: "read",
  description: "List audience drafts and their approval status.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/assistant/drafts?${orgQuery(orgOf(a, c))}`),
};
