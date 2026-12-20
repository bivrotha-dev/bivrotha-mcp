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
    "Recommendation slots: named placements with a catalog, default strategy, filters, rules and an experiment binding. list shows each slot with its preference rules; put creates or replaces one (name, catalog, strategy, filters, rules, limit, fallbacks / minItems / topUp (slot defaults for the fallback chain, RC-51), paging (store the ranked list so nextCursor pages past 100, RC-50), mix (2 to 5 {strategy, share} entries blended into one list instead of strategy, RC-58), flagKey + variantStrategies, preferences: {<key>: {mode off|lift|filter, weight}} for stated preference keys: brand and size lift 0.5 by default, category, condition, price_band and locale are off, a custom key needs `match` on its definition; 422 preference_key_unbound otherwise); delete removes by name.",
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
          enum: ["trending", "popular", "newest", "popular_in_segment", "back_in_stock", "price_dropped"],
        },
        description:
          "Default fallback chain when the strategy finds nothing; [] means none. A request's own fallbacks win.",
      },
      minItems: { type: "integer", minimum: 0, maximum: 100, description: "Default minimum; at most limit" },
      topUp: { type: "boolean", description: "Default: fill a short list from the fallbacks" },
      paging: { type: "boolean", description: "Default: store every first call's ranked list (up to 1000 items) so nextCursor pages through it" },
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
        description: "Default blend of 2 to 5 strategies by share, used instead of strategy; a request's own strategy or mix wins",
      },
      flagKey: { type: ["string", "null"] },
      variantStrategies: { type: "object", additionalProperties: { type: "string" } },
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
