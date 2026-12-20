import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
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
  description:
    "Recommendation slots: named placements with a catalog, default strategy, filters, rules and an experiment binding. list shows each slot with its preference rules; put creates or replaces one (name, catalog, strategy, filters, rules, limit, flagKey + variants (per flag variant: {strategy, filters, rules, preferences, weights, limit}, a variant sets only what it changes; strategy none shows nothing, a holdout; variantStrategies {variant: strategy} is the deprecated form), preferences: {<key>: {mode off|lift|filter, weight}} for stated preference keys: brand and size lift 0.5 by default, category, condition, price_band and locale are off, a custom key needs `match` on its definition; 422 preference_key_unbound otherwise); delete removes by name.",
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
      flagKey: { type: ["string", "null"] },
      variants: { type: "object", additionalProperties: { type: "object" } },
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
