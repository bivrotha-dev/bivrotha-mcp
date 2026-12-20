import { enc, listPages, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "prediction_scores",
  access: "read",
  toolset: "people",
  op: "GET /predictions/{name}/scores",
  description:
    "Every score of one prediction model (GET /predictions/{name}/scores): subject, score, band, " +
    "percentile, scoredAt, modelVersion (the version of the model that wrote it) and modelTrainedAt, " +
    "and by the model's kind (binary, value, next_event, uplift) value, topClass and classes. " +
    "Highest first; sort is -score (default), score or subject. minScore (0 to 1) and minPercentile " +
    "(0 to 100) cut the set; limit is 1 to 1,000 (default 100). Page with after (the previous nextCursor), " +
    "or all: true for every page. For one person use get_prediction_score; for many named people " +
    "POST /predictions/scores/lookup. An unknown model is 404 model_not_found.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { ...S.str, description: "The model's name" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      sort: { type: "string", enum: ["-score", "score", "subject"] },
      minScore: { type: "number", minimum: 0, maximum: 1 },
      minPercentile: { type: "integer", minimum: 0, maximum: 100 },
      after: { ...S.str, description: "nextCursor of the previous page" },
      all: S.all,
    },
    ["name"],
  ),
  run: (a, c) =>
    listPages(
      c,
      `/predictions/${enc(str(a, "name"))}/scores`,
      orgQuery(orgOf(a, c), {
        limit: num(a, "limit"),
        sort: opt(a, "sort"),
        minScore: num(a, "minScore"),
        minPercentile: num(a, "minPercentile"),
        cursor: opt(a, "after"),
      }),
      a.all === true,
    ),
};
