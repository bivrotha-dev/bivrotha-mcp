import { edge, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: visitor tokens (docs/edge-api.md). */
export const tool: Tool = {
  name: "visitor_token_revoke",
  access: "write",
  toolset: "people",
  op: "DELETE /v1/visitor-tokens",
  edge: true,
  description:
    "Revoke every visitor token issued so far for one anonymous id (DELETE /v1/visitor-tokens). Tokens minted after the call work. Erasing a person or withdrawing all their consent does this on its own. Idempotent; answers {subject, revokedAt, requestId}.",
  inputSchema: obj({ subject: { ...S.str, description: "The anonymous id, anon:<id> or <id>" } }, [
    "subject",
  ]),
  run: (a, c) =>
    edge(c, `/v1/visitor-tokens?subject=${encodeURIComponent(str(a, "subject"))}`, {
      method: "DELETE",
    }),
};
