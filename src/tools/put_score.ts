import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-23). */
export const tool: Tool = {
  name: "put_score",
  access: "write",
  toolset: "people",
  op: "PUT /scores/{name}",
  idempotent: true,
  description:
    "Create or replace a score defined by a formula (PUT /scores/{name}): up to 20 terms, each reading a trait (input {type: trait, path}), a computed trait ({type: computed, name}), audience membership ({type: audience, audienceId}) or another score ({type: prediction, model}), " +
    "turned into 0..1 by a transform ({type: linear, min, max} | {type: step, op, value} | {type: present}) and weighed (weight; invert counts 1 minus the value; missing is the value when the input holds nothing). " +
    "The score is the weighted mean; bands (2 to 7, ascending `below`, the last without) name its ranges, and `aspect` with `bandValues` fills an enum aspect from the band. " +
    "The name is shared with predictions (409 name_taken); an org keeps at most 20 scores. Profiles are scored from the engine's next definition sync, then as their data changes.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[A-Za-z0-9_]{1,64}$" },
      purpose: {
        type: "string",
        enum: ["analytics", "personalization_site", "measurement", "advertising"],
      },
      terms: { type: "array", minItems: 1, maxItems: 20, items: { type: "object" } },
      bands: { type: "array", minItems: 2, maxItems: 7, items: { type: "object" } },
      aspect: {
        type: "string",
        description: "An enum aspect the band fills, e.g. account.account_health",
      },
      bandValues: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Band name -> the aspect value it fills",
      },
    },
    ["name", "terms", "bands"],
  ),
  run: (a, c) => {
    const { orgId: _o, name: _n, ...spec } = a;
    return mgmt(c, `/scores/${enc(str(a, "name"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(spec),
    });
  },
};
