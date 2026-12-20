import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "create_audience",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences",
  description:
    "Create an audience from a definition ({version:2, root}; or, with kind static, a list of people added by hand or by file and no definition; GET /audiences/schema is its JSON Schema). Windows are in days (window_days, within_days) or exact seconds (window_secs, within_secs, 60 s to 31 days). A rule true for everyone or no one is refused. Rules include {type:'consent', purpose} and {type:'reachable', channel: email|sms|push|in_app, purpose} (a reachable rule without a purpose takes the audience's). A {type:'prediction', model, min_percentile} rule takes the top of a model's scores (90 is the top 10%); {type:'prediction', model, op, value} compares the raw score. The answer carries warnings for names that match nothing, each with the closest real name; a save is never refused for one. The audience fills from everyone already known within seconds, announcing them unless emit is none; dryRun: true says how many first (wouldEnter). A preference rule's key is a standard key (size, sizes, brand, category, price_band, price_bands, condition, locale, channel_email, channel_sms, channel_push, channel_in_app, not_interested, hidden_brands, topics, paused_until) or a custom key declared with PUT /preferences/definitions, optionally followed by a path into the value (price_band.max; sizes.<domain> lists the sizes stated for a garment domain, such as sizes.shoes contains 10.5); an unknown key is a 422. Prefer draft_audience when a human should review it. Event rules can aggregate a property: {type:'event', name, agg: sum|avg|min|max|unique_count, property, op, value, window_days} (whole days; count is the default) (a most_frequent computed trait is text: compare with eq, ne, contains or exists), and {type:'event', name, first_ever:true} matches people whose first such event falls inside the window. A {type:'sequence'} rule can carry steps: 2 to 5 {name, where} steps with match_on (event attributes equal in every step, such as cart_id); the older from/then form still works. A computed rule over a text trait (first, last, most_frequent) compares text. {type:'audience', id, member} is true while the person is (member true) or is not (member false) in another audience of the org, manual members included; audiences may read each other 5 levels deep and never in a loop (the save says unknown_audience, cycle or max_depth_5).",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      definition: {
        type: "object",
        description: "Required unless kind is static (a list has no definition)",
      },
      kind: {
        type: "string",
        enum: ["dynamic", "static"],
        description:
          "dynamic (default: members come from definition) or static (a list: members are added by hand or by file with add_audience_members, never evaluated; send no definition). Fixed at creation.",
      },
      webhook: {
        type: "object",
        description:
          "What the audience_entered / audience_exited webhooks carry: features ('all', 'none' or an array of feature keys), traits (up to 50 trait paths put in profile.traits; only values the audience's purpose may read are sent) and event (whether the event that caused the change is included, default true).",
        properties: {
          features: {
            anyOf: [
              { enum: ["all", "none"] },
              { type: "array", items: { type: "string" }, maxItems: 50 },
            ],
          },
          traits: { type: "array", items: { type: "string" }, maxItems: 50 },
          event: { type: "boolean" },
        },
        additionalProperties: false,
      },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
      unit: { enum: ["person", "group"] },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      groupId: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description:
          "The group that owns the audience (person audiences only): its rules read that group's events and relationship traits, never data about the whole org.",
      },
      activationRole: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      propertyIds: {
        type: "array",
        items: { type: "string", format: "uuid" },
        maxItems: 20,
        description:
          "Count the events of these properties only (default: every property). Traits, preferences and scores stay organization-wide.",
      },
      enterAfterSecs: {
        type: "integer",
        minimum: 0,
        maximum: 604800,
        description:
          "Seconds a person must match before entering (0 = at once). Someone who stops matching sooner never enters and no audience_entered is sent. Delivery is within about 15 s of the time.",
      },
      exitGraceSecs: {
        type: "integer",
        minimum: 0,
        maximum: 604800,
        description:
          "Seconds a person must stop matching before leaving (0 = at once). Someone who matches again sooner never leaves and no audience_exited is sent.",
      },
      emit: {
        type: "string",
        enum: ["all", "none"],
        description:
          "Whether the people a new or changed definition moves are announced (audience_entered / audience_exited, destinations, journeys). Default all; none applies the change to everyone silently.",
      },
    },
    ["name"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
