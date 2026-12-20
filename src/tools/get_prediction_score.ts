import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "get_prediction_score",
  access: "read",
  toolset: "people",
  op: "GET /predictions/scores",
  description:
    "One subject's score from a predictive model (GET /predictions/scores): `status` is scored, or " +
    "not_scored with a `reason` (model_untrained, opted_out, no_consent, not_in_population, " +
    "too_few_events, pending), plus the percentile `band` and `percentile`. By the model's kind " +
    "(binary, value, next_event, uplift, time_to_event, category) it also has `value` (the predicted " +
    "amount, days or uplift), `currency` (a value model of revenue), `pWithin` and `date` (a " +
    "time_to_event model: the chance of the event within 7, 14, 30, 60 and 90 days, and the day it " +
    "is expected), `topClass`, `classes` and `top` (the likeliest values of a next_event or category " +
    "model); `score` is 0..1 for every kind. history=true adds the " +
    "score history, newest first, and the 30-day trend. An unknown model is 404 model_not_found. " +
    "For many subjects use the bulk route POST /predictions/scores/lookup (1,000 per call).",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { ...S.str, description: "The model's name" },
      subject: { ...S.str, description: "Any id of the person" },
      history: { type: "boolean", description: "Add the score history and the 30-day trend" },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 400,
        description: "With history: how many points (default 30)",
      },
    },
    ["name", "subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/predictions/scores?${orgQuery(orgOf(a, c), {
        name: str(a, "name"),
        subject: str(a, "subject"),
        history: a.history === true ? "1" : undefined,
        limit: a.history === true ? num(a, "limit") : undefined,
      })}`,
    ),
};
