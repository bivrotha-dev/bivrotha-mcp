import { mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "draft_audience",
  access: "write",
  toolset: "audiences",
  op: "POST /assistant/drafts",
  description:
    "Draft an audience from a natural-language description. Creates a DRAFT only (audited as actor=agent); a human, or a different token whose user holds the approver role, must approve it.",
  inputSchema: obj({ orgId: S.org, description: S.str }, ["description"]),
  run: (a, c) =>
    mgmt(c, "/assistant/drafts", post({ orgId: orgOf(a, c), description: str(a, "description") })),
};
