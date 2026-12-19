import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audience_drafts",
  access: "read",
  toolset: "audiences",
  op: "GET /assistant/drafts",
  description: "List audience drafts and their approval status.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/assistant/drafts?${orgQuery(orgOf(a, c))}`),
};
