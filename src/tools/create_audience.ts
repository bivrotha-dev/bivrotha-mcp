import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "create_audience",
  access: "write",
  description:
    "Create an audience from a definition ({version:2, root}; GET /audiences/schema is its JSON Schema). Windows are in days (window_days, within_days) or exact seconds (window_secs, within_secs, 60 s to 31 days). A rule true for everyone or no one is refused. Rules include {type:'consent', purpose} and {type:'reachable', channel: email|sms|push|in_app, purpose} (a reachable rule without a purpose takes the audience's). A {type:'prediction', model, min_percentile} rule takes the top of a model's scores (90 is the top 10%); {type:'prediction', model, op, value} compares the raw score. The answer carries warnings for names that match nothing, each with the closest real name; a save is never refused for one. Prefer draft_audience when a human should review it.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      definition: { type: "object" },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
    },
    ["name", "definition"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/audiences?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
