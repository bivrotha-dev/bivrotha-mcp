import { edge, lookalikeQuery, obj, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_score",
  access: "read",
  toolset: "analytics",
  op: "POST /v1/lookalike/score",
  edge: true,
  description:
    "How similar one visitor is to a seed (e.g. best_customers): {score, percentile} from the edge " +
    "(POST /v1/lookalike/score). Give anonymousId or accountId, or context for a first-time visitor.",
  inputSchema: obj(
    {
      seed: S.str,
      anonymousId: S.str,
      accountId: S.str,
      context: {
        type: "object",
        description: "First request and session, as for lookalike_query",
      },
      explain: {
        type: "boolean",
        description:
          "Also answer `explain` (the closest dimensions) and `explainValues` (values the asker shares with 50 or more of the seed's members); site seeds only",
      },
    },
    ["seed"],
  ),
  run: (a, c) => {
    const { subject, context } = lookalikeQuery(a);
    const explain = a.explain === true ? { explain: true } : {};
    return edge(
      c,
      "/v1/lookalike/score",
      post({ seed: str(a, "seed"), subject, context, ...explain }),
    );
  },
};
