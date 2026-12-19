import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const ACTIONS = ["list", "put", "delete"];
const TYPES = ["string", "number", "boolean", "string_list", "enum", "enum_list", "price_band"];

/** Group: preferences (PREF-3, MK-42). */
export const tool: Tool = {
  name: "preference_definitions",
  access: "write",
  toolset: "people",
  output: OUT.preference_definitions,
  description:
    "The preference vocabulary: list the standard keys and this org's custom keys; put declares a custom key (key, type, allowed, description) and, with match {field, mode lift|filter, weight}, binds it to an item field so recommend can rank by it (field is id, brand, category, owner, locale, currency or attributes.<key>); delete removes a custom key.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ACTIONS },
      key: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      type: { type: "string", enum: TYPES },
      allowed: { type: "array", items: { type: "string" }, maxItems: 200 },
      description: { type: "string", maxLength: 500 },
      match: {
        type: ["object", "null"],
        properties: {
          field: { type: "string" },
          mode: { type: "string", enum: ["lift", "filter"] },
          weight: { type: "number", minimum: 0, maximum: 5 },
        },
        required: ["field", "mode"],
      },
    },
    ["action"],
  ),
  sensitiveWhen: (a) => a.action === "delete",
  preview: (a) => `Delete the custom preference key ${String(a.key)} and its definition.`,
  run: (a, c) => {
    const org = orgOf(a, c);
    const action = str(a, "action");
    if (action === "list") return mgmt(c, `/preferences/definitions?${orgQuery(org)}`);
    if (action === "delete")
      return mgmt(c, `/preferences/definitions?${orgQuery(org, { key: str(a, "key") })}`, {
        method: "DELETE",
      });
    if (action === "put") {
      const { orgId: _o, action: _a, ...def } = a;
      str(a, "key");
      str(a, "type");
      return mgmt(c, `/preferences/definitions?${orgQuery(org)}`, { method: "PUT", ...json(def) });
    }
    throw new Error(`action must be one of ${ACTIONS.join(", ")}`);
  },
};
