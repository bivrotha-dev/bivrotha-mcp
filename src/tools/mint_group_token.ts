import { edge, obj, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "mint_group_token",
  access: "write",
  toolset: "keys",
  op: "POST /v1/group-tokens",
  edge: true,
  preview: (a) =>
    `mint a read token for group ${String(a.group)} with scopes ${JSON.stringify(a.scopes)}`,
  description:
    "Mint a short-lived read token bound to one group (POST /v1/group-tokens, server credentials). Scopes: group:read, group:relationship, group:relationship:write, group:analytics, group:audiences, group:recommend. ttlSeconds is 60 to the organisation's ceiling (default 900). 409 group_tokens_disabled when the organisation has not turned group tokens on (put_group_token_policy). The token cannot be revoked alone; revoke every outstanding one with put_group_token_policy revokedBefore. The token is shown once: do not log it.",
  inputSchema: obj(
    {
      group: S.str,
      scopes: {
        type: "array",
        minItems: 1,
        items: {
          type: "string",
          enum: [
            "group:read",
            "group:relationship",
            "group:relationship:write",
            "group:analytics",
            "group:audiences",
            "group:recommend",
          ],
        },
      },
      ttlSeconds: { type: "integer", minimum: 60, maximum: 86400 },
    },
    ["group", "scopes"],
  ),
  run: (a, c) =>
    edge(
      c,
      "/v1/group-tokens",
      post({
        group: str(a, "group"),
        scopes: a.scopes,
        ...(typeof a.ttlSeconds === "number" ? { ttlSeconds: a.ttlSeconds } : {}),
      }),
    ),
};
