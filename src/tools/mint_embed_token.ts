import { edge, obj, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: embeds on other people's sites (docs/guides/embeds.md). */
export const tool: Tool = {
  name: "mint_embed_token",
  access: "write",
  toolset: "keys",
  op: "POST /v1/embed-tokens",
  edge: true,
  description:
    "Mint an embed token (POST /v1/embed-tokens, property secret) for recommendations on a page of a site you do not own. The token works only from the one https origin named, only for POST /v1/recommend and the event routes, only for the listed slots, and shows only the one group's items; nothing about the visitor is stored. Answers {token, header, origin, group, slots, expiresAt}; the token is shown once, so give it to the person who places it and never log it.",
  inputSchema: obj(
    {
      origin: { ...S.str, description: "The page's origin, https://host[:port], no path" },
      group: {
        ...S.str,
        description: "The owner group whose items the embed may show (at most 128 characters)",
      },
      slots: { ...strs, description: "One to 20 recommendation slot ids the embed may ask for" },
      ttlSeconds: {
        type: "integer",
        minimum: 60,
        maximum: 2592000,
        description: "Lifetime; default 86400",
      },
    },
    ["origin", "group", "slots"],
  ),
  run: (a, c) =>
    edge(
      c,
      "/v1/embed-tokens",
      post({
        origin: a.origin,
        group: a.group,
        slots: a.slots,
        ...(a.ttlSeconds ? { ttlSeconds: a.ttlSeconds } : {}),
      }),
    ),
};
