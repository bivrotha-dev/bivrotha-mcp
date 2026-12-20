import { mgmt, obj, orgOf, orgQuery, post, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md, "Landing page: tell us what it is"): the org's URL map (RC-98). */
export const tool: Tool = {
  name: "lookalike_url_map",
  op: "GET /lookalike/url-map",
  access: "write",
  toolset: "analytics",
  description:
    "The URL map that turns a landing URL into a category, an item or an owner for lookalike queries that send context.landingUrl (RC-98). action get reads it; set replaces the whole map (rules, at most 200, first match wins; an empty list removes it; needs property.manage); test answers which rule a URL matches, what it captured and the taxonomy node the landing resolves to. A pattern is a path of literal segments, the captures {category}, {itemId} and {owner} (once each) and a final *; or give a fixed category instead of a {category} capture. No host, no query.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ["get", "set", "test"] },
      rules: {
        type: "array",
        maxItems: 200,
        description:
          'set: [{"pattern":"/c/{category}/*"},{"pattern":"/listing/{itemId}"},{"pattern":"/sale/*","category":"lifestyle.fashion"}]',
        items: {
          type: "object",
          required: ["pattern"],
          properties: { pattern: { type: "string" }, category: { type: "string" } },
        },
      },
      url: { type: "string", description: "test: an absolute http(s) URL" },
    },
    ["action"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c));
    const action = str(a, "action");
    if (action === "get") return mgmt(c, `/lookalike/url-map?${q}`);
    if (action === "set") {
      if (!Array.isArray(a.rules))
        throw new Error("set needs rules (an empty list removes the map)");
      return mgmt(c, `/lookalike/url-map?${q}`, put({ rules: a.rules }));
    }
    if (action === "test")
      return mgmt(c, `/lookalike/url-map/test?${q}`, post({ url: str(a, "url") }));
    throw new Error("action must be get, set or test");
  },
};
