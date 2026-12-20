import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "preview_audience",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/preview",
  description:
    "Size of an unsaved audience definition before create_audience: the estimate (exact, or sampled with its margin above 200,000 profiles), a count per rule alone and combined, and warnings for names that match nothing (with the closest real name). Counts under kMin are withheld. Besides the event, trait and other rules, two read people's reachability: {type:'consent', purpose} (the person grants the purpose) and {type:'reachable', channel: email|sms|push|in_app, purpose} (an address on file, the channel not switched off, the purpose consented).",
  inputSchema: obj(
    {
      orgId: S.org,
      definition: { type: "object" },
      usage: { type: "string", description: "first_party, export, advertising or network" },
      kMin: { type: "integer", minimum: 1 },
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
