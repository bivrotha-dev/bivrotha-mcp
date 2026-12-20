import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences (docs/audiences-journeys-predictions.md#similar-interests). */
export const tool: Tool = {
  name: "audience_similar_interests",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/{id}/similar-interests",
  description:
    "An interest-similarity rule for people who have the same interests as an audience of 50 or more members. Answers the rule (`definition`), the interests it is built from and `method: interest_affinity`; it changes nothing until you create an audience from the rule. For similarity over the whole profile (purchases, timing, arrival context) use a lookalike seed instead (lookalike_seeds, lookalike_query). `minCosine` (0..1, default 0.8) is how close an interest profile must be, `top` (1..100, default 20) how many interests the rule names, `network` also uses the shared network pool when the organisation takes part. This is the renamed audience lookalike call.",
  inputSchema: obj(
    {
      orgId: S.org,
      audienceId: { type: "string", description: "The audience whose members' interests are used" },
      minCosine: { type: "number", minimum: 0, maximum: 1, description: "Default 0.8" },
      top: { type: "integer", minimum: 1, maximum: 100, description: "Default 20" },
      network: { type: "boolean", description: "Also use the network pool (default false)" },
    },
    ["audienceId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/audiences/${enc(str(a, "audienceId"))}/similar-interests?${orgQuery(orgOf(a, c))}`,
      post({
        ...(typeof a.minCosine === "number" && { minCosine: a.minCosine }),
        ...(typeof a.top === "number" && { top: a.top }),
        ...(typeof a.network === "boolean" && { network: a.network }),
      }),
    ),
};
