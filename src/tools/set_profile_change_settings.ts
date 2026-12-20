import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const unit = { type: "number", exclusiveMinimum: 0, maximum: 1 };

/** Group: profiles. */
export const tool: Tool = {
  name: "set_profile_change_settings",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/changes/settings",
  idempotent: true,
  preview: (a) =>
    `set the profile change rules${a.models ? ` (per-model rules for ${Object.keys(a.models as object).join(", ")} replace the stored ones)` : ""}; fields left out keep their value`,
  description:
    "Set what makes the profile change feed record a change (PUT /profiles/changes/settings). Every " +
    "field is optional and one left out keeps its value. `models` is `{<model>: {scoreDelta?, " +
    "bands?}}`: bands are 1 to 4 ascending cut values in 0..1, and a score_moved change is then also " +
    "recorded whenever the score crosses a cut (detail.fromBand / toBand: low, medium, high for two " +
    "cuts). Sending models replaces the whole map ({} clears it). A model name that is not an active " +
    "model is 422 unknown_model. Audited as profile_changes.settings.",
  inputSchema: obj({
    orgId: S.org,
    interestThreshold: unit,
    scoreDelta: unit,
    scoreMoveMode: { type: "string", enum: ["delta", "band", "percentile"] },
    scorePercentileDelta: { type: "number", exclusiveMinimum: 0, maximum: 100 },
    models: {
      type: "object",
      additionalProperties: {
        type: "object",
        additionalProperties: false,
        properties: {
          scoreDelta: unit,
          bands: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "number", minimum: 0, maximum: 1 },
          },
        },
      },
    },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(
      c,
      `/profiles/changes/settings?${orgQuery(orgOf(a, c))}`,
      put({ orgId: orgOf(a, c), ...body }),
    );
  },
};
