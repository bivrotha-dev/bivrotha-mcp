import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "preview_audience",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/preview",
  description:
    "Size of an unsaved audience definition before create_audience: the estimate (exact, or sampled with its margin above 200,000 profiles), a count per rule alone and combined, and warnings for names that match nothing (with the closest real name). Counts under kMin are withheld. Besides the event, trait and other rules, two read people's reachability: {type:'consent', purpose} (the person grants the purpose) and {type:'reachable', channel: email|sms|push|in_app, purpose} (an address on file, the channel not switched off, the purpose consented). Event rules can aggregate a property: {type:'event', name, agg: sum|avg|min|max|unique_count, property, op, value, window_days} (whole days; count is the default) (a most_frequent computed trait is text: compare with eq, ne, contains or exists), and {type:'event', name, first_ever:true} matches people whose first such event falls inside the window. A {type:'sequence'} rule can carry steps: 2 to 5 {name, where} steps with match_on (event attributes equal in every step, such as cart_id); the older from/then form still works. A computed rule over a text trait (first, last, most_frequent) compares text. {type:'audience', id, member} is true while the person is (member true) or is not (member false) in another audience of the org, manual members included; audiences may read each other 5 levels deep and never in a loop (the save says unknown_audience, cycle or max_depth_5).",
  inputSchema: obj(
    {
      orgId: S.org,
      definition: { type: "object" },
      usage: { type: "string", description: "first_party, export, advertising or network" },
      kMin: { type: "integer", minimum: 1 },
      propertyIds: {
        type: "array",
        items: { type: "string", format: "uuid" },
        maxItems: 20,
        description:
          "Count the events of these properties only (default: every property). Traits, preferences and scores stay organization-wide.",
      },
      purpose: {
        type: "string",
        description: "The purpose a reachable rule without one is read under (default analytics)",
      },
    },
    ["definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences/preview?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
