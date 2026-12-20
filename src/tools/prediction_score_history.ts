import { enc, listPages, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "prediction_score_history",
  access: "read",
  toolset: "people",
  op: "GET /predictions/{name}/scores/history",
  description:
    "One person's score history for a prediction model (GET /predictions/{name}/scores/history), " +
    "newest first: score, band, percentile, modelVersion and at. A point is written for the first " +
    "score and then when the band changed or the score moved by 0.01. limit is 1 to 400 (default 30); " +
    "page with after, or all: true. A person with no history is an empty list.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { ...S.str, description: "The model's name" },
      subject: { ...S.str, description: "Any id of the person" },
      limit: { type: "integer", minimum: 1, maximum: 400 },
      after: { ...S.str, description: "nextCursor of the previous page" },
      all: S.all,
    },
    ["name", "subject"],
  ),
  run: (a, c) =>
    listPages(
      c,
      `/predictions/${enc(str(a, "name"))}/scores/history`,
      orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        limit: num(a, "limit"),
        cursor: opt(a, "after"),
      }),
      a.all === true,
      400,
    ),
};
