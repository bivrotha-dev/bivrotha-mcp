import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const ACTIONS = ["list", "put", "delete"];
const RULE = {
  type: "object",
  properties: {
    mode: { type: "string", enum: ["off", "lift", "filter"] },
    weight: { type: "number", minimum: 0, maximum: 5, description: "Lift only, default 0.5" },
  },
  required: ["mode"],
};

/** Group: recommendation slots (REC-4, MK-42). */
export const tool: Tool = {
  name: "catalog_slots",
  access: "write",
  toolset: "catalog",
  output: OUT.catalog_slots,
  description:
    "Recommendation slots: named placements with a catalog, default strategy, filters, rules and an experiment binding. list shows each slot with its preference rules; put creates or replaces one (name, catalog, strategy, filters, rules, limit, timeoutMs (default deadline in ms, 20-5000, null for none), fallbacks / minItems / topUp (slot defaults for the fallback chain, RC-51), paging (store the ranked list so nextCursor pages past 100, RC-50), mix (2 to 5 {strategy, share} entries blended into one list instead of strategy, RC-58; a flag variant that names a strategy replaces it), flagKey + variants (per flag variant: {strategy, filters, rules, preferences, weights, limit}, a variant sets only what it changes; strategy none shows nothing, a holdout; variantStrategies {variant: strategy} is the deprecated form), preferences: {<key>: {mode off|lift|filter, weight}} for stated preference keys: brand and size lift 0.5 by default, category, condition, price_band and locale are off, a custom key needs `match` on its definition; 422 preference_key_unbound otherwise; attribution: {clickWindowDays 1-30 default 7, viewWindowDays 0-30 default 1}, how long after a click or a view a purchase still counts for the slot without a recommendation_converted event; goals: up to 10 {event, match item|owner} events that count as a conversion besides a purchase, each reported as its own rate; primaryGoal: click (default), purchase or one goal's event, the goal the report's lift is computed on, 400 naming primaryGoal otherwise; rules.fatigue {after, withinDays, weight, exclude}: demote or leave out an item shown too often without a click, RC-68; sponsored {positions, minRelevance, max}: where a request's sponsored candidates are placed, RC-69; exposure {field, maxShare, minSample, explore}: hold back owners or brands that take too large a share of impressions and explore under-exposed ones, RC-55; similarity {weights, mustMatch, priceScale}: tunes the similar strategy, RC-61; rules.diversity is one {field, max, minGap} or a list of up to 5); delete removes by name.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ACTIONS },
      name: { type: "string", pattern: "^[a-z0-9][a-z0-9_-]{0,63}$" },
      catalog: S.str,
      strategy: S.str,
      filters: { type: "object" },
      rules: { type: "object" },
      preferences: { type: "object", additionalProperties: RULE },
      limit: { type: "integer", minimum: 1, maximum: 100 },
      fallbacks: {
        type: "array",
        maxItems: 5,
        items: {
          type: "string",
          enum: [
            "trending",
            "popular",
            "newest",
            "popular_in_segment",
            "back_in_stock",
            "price_dropped",
          ],
        },
        description:
          "Default fallback chain when the strategy finds nothing; [] means none. A request's own fallbacks win.",
      },
      minItems: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        description: "Default minimum; at most limit",
      },
      topUp: { type: "boolean", description: "Default: fill a short list from the fallbacks" },
      timeoutMs: { type: ["integer", "null"], minimum: 20, maximum: 5000 },
      paging: {
        type: "boolean",
        description:
          "Default: store every first call's ranked list (up to 1000 items) so nextCursor pages through it",
      },
      mix: {
        type: "array",
        minItems: 2,
        maxItems: 5,
        items: {
          type: "object",
          required: ["strategy", "share"],
          properties: {
            strategy: { type: "string" },
            share: { type: "number", exclusiveMinimum: 0 },
            itemId: { type: "string" },
            itemIds: { type: "array", items: { type: "string" }, maxItems: 50 },
            segmentId: { type: "string" },
          },
        },
        description:
          "Default blend of 2 to 5 strategies by share, used instead of strategy; a request's own strategy or mix wins",
      },
      flagKey: { type: ["string", "null"] },
      variants: { type: "object", additionalProperties: { type: "object" } },
      variantStrategies: { type: "object", additionalProperties: { type: "string" } },
      attribution: {
        type: "object",
        properties: {
          clickWindowDays: { type: "integer", minimum: 1, maximum: 30 },
          viewWindowDays: { type: "integer", minimum: 0, maximum: 30 },
        },
      },
      goals: {
        type: "array",
        maxItems: 10,
        items: {
          type: "object",
          properties: {
            event: { type: "string", maxLength: 120 },
            match: { type: "string", enum: ["item", "owner"] },
          },
          required: ["event"],
        },
      },
      primaryGoal: { type: "string", maxLength: 120 },
      exposure: {
        type: "object",
        description:
          "The slot's exposure rule (RC-55): field owner|brand (impressions are counted from recommendation_shown events), maxShare (0 to 1: a value at or above that share of today's impressions, once the slot has minSample of them, default 1000, goes behind the others, never removed), explore {share 0 to 0.5, belowShown, windowDays 1-90 default 7}: round(share x limit) positions (at least 1 from limit 5) go to the newest items of values shown fewer than belowShown times. Omit it to clear the rule. recommend_exposure_report shows the counts.",
        required: ["field"],
        properties: {
          field: { type: "string", enum: ["owner", "brand"] },
          maxShare: { type: "number", exclusiveMinimum: 0, maximum: 1 },
          minSample: { type: "integer", minimum: 0 },
          explore: {
            type: "object",
            required: ["share", "belowShown"],
            properties: {
              share: { type: "number", exclusiveMinimum: 0, maximum: 0.5 },
              belowShown: { type: "integer", minimum: 1 },
              windowDays: { type: "integer", minimum: 1, maximum: 90 },
            },
          },
        },
      },
      similarity: {
        type: "object",
        description:
          "Tunes the similar strategy (RC-61): weights {field: -1..5} (taxonomy, category, brand, owner, price, attributes, department, gender, size, condition, color, material, attributes.<key>; negative is a penalty; unnamed fields keep their defaults), mustMatch [fields a candidate must share with the anchor; size compares through the size conversion table], priceScale (default 2). A request's own similarity wins. {} clears it.",
        properties: {
          weights: {
            type: "object",
            additionalProperties: { type: "number", minimum: -1, maximum: 5 },
          },
          mustMatch: { type: "array", maxItems: 10, items: { type: "string" } },
          priceScale: { type: "number", exclusiveMinimum: 1, maximum: 1000 },
        },
      },
      sponsored: {
        type: "object",
        description:
          "Where the sponsored candidates a recommend request sends are placed in this slot (RC-69): positions (1-based, at most 10), minRelevance (0 to 1, default 0.3), max. {} clears it. The request brings the candidates.",
        properties: {
          positions: {
            type: "array",
            minItems: 1,
            maxItems: 10,
            items: { type: "integer", minimum: 1 },
          },
          minRelevance: { type: "number", minimum: 0, maximum: 1 },
          max: { type: "integer", minimum: 1, maximum: 10 },
        },
      },
    },
    ["action"],
  ),
  sensitiveWhen: (a) => a.action === "delete",
  preview: (a) => `Delete slot ${String(a.name)}; requests that name it answer 404 unknown_slot.`,
  run: (a, c) => {
    const org = orgOf(a, c);
    const action = str(a, "action");
    if (action === "list") return mgmt(c, `/catalogs/slots?${orgQuery(org)}`);
    if (action === "delete")
      return mgmt(c, `/catalogs/slots?${orgQuery(org, { name: str(a, "name") })}`, {
        method: "DELETE",
      });
    if (action === "put") {
      const { orgId: _o, action: _a, ...slot } = a;
      str(a, "name");
      str(a, "catalog");
      return mgmt(c, `/catalogs/slots?${orgQuery(org)}`, { method: "PUT", ...json(slot) });
    }
    throw new Error(`action must be one of ${ACTIONS.join(", ")}`);
  },
};
