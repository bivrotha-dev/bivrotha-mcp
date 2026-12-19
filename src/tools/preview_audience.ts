import { mgmt, obj, orgOf, post, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: audiences. */
export const tool: Tool = {
  name: "preview_audience",
  access: "read",
  description:
    "Approximate size of an unsaved audience definition (k-gated: small counts are suppressed). Use before create_audience.",
  inputSchema: obj({ orgId: S.org, definition: { type: "object" } }, ["definition"]),
  run: (a, c) => mgmt(c, "/agents/preview", post({ orgId: orgOf(a, c), definition: a.definition })),
};
