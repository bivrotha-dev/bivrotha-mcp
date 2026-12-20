import { mgmt, obj, orgOf, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "create_prediction",
  access: "write",
  toolset: "people",
  op: "POST /predictions",
  description:
    "Create a predictive model (POST /predictions) from an outcome `template` ({kind: likely_to_buy, likely_to_churn, ..., name, targetEvent, windowDays, purpose}) or, for the advanced form, a full `spec` " +
    "(name, features, purpose, label_event, horizon_days, label_absent, holdout_pct, min_examples, l2, learning_rate, epochs, population, anchor). Give exactly one of them. " +
    "To score each person from their own starting point, give spec.anchor {event, observe_hours} or, in a template, anchorEvent and observeHours (1 to 720): a person is scored once, observe_hours after their first anchor event. " +
    "The model trains on the org's stored events and scores people on the engine's next prediction pass, so a new model shows `model_untrained` until it has trained. " +
    "Saving a spec of a name that exists edits it and retrains (update_prediction is the explicit form).",
  inputSchema: obj(
    {
      orgId: S.org,
      template: {
        type: "object",
        description: "An outcome template: {kind, name?, targetEvent?, windowDays?, purpose?, anchorEvent?, observeHours?}",
        properties: {
          kind: { type: "string" },
          name: { type: "string" },
          targetEvent: { type: "string" },
          windowDays: { type: "integer", minimum: 1, maximum: 90 },
          purpose: { type: "string" },
          anchorEvent: { type: "string", description: "Score each person observeHours after their first of this event" },
          observeHours: { type: "integer", minimum: 1, maximum: 720 },
        },
        required: ["kind"],
      },
      spec: { type: "object", description: "A full model spec (camelCase or snake_case)" },
    },
    [],
  ),
  run: (a, c) => {
    if ((a.template === undefined) === (a.spec === undefined))
      throw new Error("give exactly one of template or spec");
    return mgmt(
      c,
      "/predictions",
      post({ orgId: orgOf(a, c), ...(a.template ? { template: a.template } : { spec: a.spec }) }),
    );
  },
};
