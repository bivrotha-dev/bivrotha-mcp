import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const TYPES = ["string", "number", "boolean", "string_list", "enum", "enum_list", "price_band"];

/** Group: preferences (PF-118). */
export const tool: Tool = {
  name: "put_preference_definition",
  access: "write",
  toolset: "people",
  op: "PUT /preferences/definitions",
  idempotent: true,
  description:
    "Declare or change a custom preference key (PUT /preferences/definitions): key, type, allowed values for an enum and a description. " +
    "With match {field, mode lift|filter, weight} the key also ranks recommendations by an item field (id, brand, category, owner, locale, currency or attributes.<key>). " +
    "A key that is also an aspect a person can state is the same record as that aspect (see the profiles guide). The key cannot be a standard key. Use list_preference_definitions to see what exists.",
  inputSchema: obj(
    {
      orgId: S.org,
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
    ["key", "type"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...def } = a;
    str(a, "key");
    str(a, "type");
    return mgmt(c, `/preferences/definitions?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(def),
    });
  },
};
