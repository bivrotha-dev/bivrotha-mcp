import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "create_audience",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences",
  description:
    "Create an audience from a definition ({version:2, root}; GET /audiences/schema is its JSON Schema). Windows are in days (window_days, within_days) or exact seconds (window_secs, within_secs, 60 s to 31 days). A rule true for everyone or no one is refused. Rules include {type:'consent', purpose} and {type:'reachable', channel: email|sms|push|in_app, purpose} (a reachable rule without a purpose takes the audience's). The answer carries warnings for names that match nothing, each with the closest real name; a save is never refused for one. A preference rule's key is a standard key (size, brand, category, price_band, price_bands, condition, locale, channel_email, channel_sms, channel_push, channel_in_app, not_interested, hidden_brands, topics, paused_until) or a custom key declared with PUT /preferences/definitions, optionally followed by a path into the value (price_band.max); an unknown key is a 422. Prefer draft_audience when a human should review it.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
      unit: { enum: ["person", "group"] },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      activationRole: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
    },
    ["name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
