import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const RULE = {
  type: "object",
  properties: {
    mode: { type: "string", enum: ["off", "lift", "filter"] },
    weight: { type: "number", minimum: 0, maximum: 5, description: "Lift only, default 0.5" },
  },
  required: ["mode"],
};
const LIST = (max: number) => ({ type: "array", items: { type: "string" }, maxItems: max });

/** Group: recommendations over a stored catalog (docs/recommendations.md). */
export const tool: Tool = {
  name: "recommend_catalog",
  access: "read",
  toolset: "analytics",
  op: "POST /recommend",
  description:
    "Recommend catalog items with the one recommend body (POST /api/v1/recommend, the edge's /v1/recommend): a slot, or catalog + strategy. scope.owner stays inside one seller's items (an empty store answers fallback empty_scope). preferences sets per-key rules (mode off|lift|filter, weight) for stated preferences. session carries what this conversation asked for (brands, categories, sizes, price range, avoid, anchors); it overrides stored preferences for the call and applies without consent. session.persist records it as inferred preferences (needs actor and subject). The answer says why each item was picked (reason, reason.matched, preferences). Use `recommend` instead to re-rank ids with the engine only.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: { type: "string", description: "Anonymous or account id; omit for non-personal" },
      slot: S.str,
      catalog: S.str,
      strategy: S.str,
      itemId: S.str,
      candidateIds: { ...LIST(1000), description: "Re-rank mode: rank only these ids" },
      candidates: {
        type: "array",
        maxItems: 1000,
        items: { type: "object", description: "{id, brand, size, category, price, ...}" },
      },
      seenIds: LIST(1000),
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      filters: { type: "object", description: "priceMin, priceMax, owners, brands, strict, ..." },
      rules: {
        type: "object",
        description:
          "pin, boost, bury, diversity (one {field, max, minGap} or a list of up to 5), explore, fatigue, affinity {price, condition}, statedPreference {weight, perField}, networkInterests. A boost or bury entry is {field, weight} with one matcher: value, values (any of up to 100), range {gte, gt, lte, lt} or decay (a half-life such as 14d on createdAt, updatedAt or restockedAt); op lt, lte, gt or gte with value compares numerically; add currency with a price field",
      },
      scope: {
        type: "object",
        properties: { owner: { type: "string", minLength: 1, maxLength: 256 } },
        required: ["owner"],
      },
      preferences: { type: "object", additionalProperties: RULE },
      session: {
        type: "object",
        properties: {
          brands: LIST(20),
          categories: LIST(20),
          sizes: LIST(20),
          priceMin: { type: "number", minimum: 0 },
          priceMax: { type: "number", minimum: 0 },
          currency: { type: "string", pattern: "^[A-Z]{3}$" },
          avoid: {
            type: "object",
            properties: { brands: LIST(100), categories: LIST(100), ids: LIST(100) },
          },
          anchors: LIST(20),
          persist: { type: "boolean" },
          actor: { type: "string", maxLength: 128, description: "e.g. agent:shop" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },
    [],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/recommend?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
