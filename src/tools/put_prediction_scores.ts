import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-96). */
export const tool: Tool = {
  name: "put_prediction_scores",
  access: "write",
  toolset: "people",
  op: "PUT /predictions/{name}/scores",
  idempotent: true,
  description:
    "Upload scores you computed yourself to an external model (PUT /predictions/{name}/scores): up to 1,000 rows {subject, score 0..1, scoredAt?, value?} in one call. " +
    "The model is defined first with update_prediction and {source: external, purpose, card: {target}}; it is never trained. " +
    'Each row is checked on its own: the answer is {accepted, rejected: [{index, subject, error}]} with error no_consent (no consent for the model\'s purpose), opted_out (the person objected to automated scoring), stale (older than the stored score), future or duplicate. ' +
    "Stored scores work like native ones in audiences, flags, bands and score_moved. Sending the same rows again changes nothing. 404 model_not_found; 409 not_external for a model that scores people itself.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[A-Za-z0-9_]{1,64}$" },
      scores: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: {
          type: "object",
          properties: {
            subject: { type: "string" },
            score: { type: "number", minimum: 0, maximum: 1 },
            scoredAt: { type: "string", description: "RFC 3339; default now" },
            value: { description: "A number, or text shown as the top class" },
          },
          required: ["subject", "score"],
        },
      },
    },
    ["name", "scores"],
  ),
  run: (a, c) =>
    mgmt(c, `/predictions/${enc(str(a, "name"))}/scores?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json({ scores: a.scores }),
    }),
};
