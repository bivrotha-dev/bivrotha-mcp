import { mgmt, obj, opt, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (PREF-1, PREF-5). */
export const tool: Tool = {
  name: "set_preferences",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/preferences",
  idempotent: true,
  // a call whose values are all null clears keys of the person: that needs the user's confirmation
  sensitiveWhen: (a) => {
    const v = a.values;
    if (!v || typeof v !== "object" || Array.isArray(v)) return false;
    const vals = Object.values(v as Record<string, unknown>);
    return vals.length > 0 && vals.every((x) => x === null);
  },
  preview: (a) =>
    `Clear ${Object.keys((a.values ?? {}) as object).join(", ")} for ${String(a.subject)}: the stored values are removed.`,
  description:
    "Set preferences of a subject: values maps key to value (null clears a key). A key may be an aspect key a person can state: commerce.favorite_brands is the same record as brand (also locale, channel_*, condition, hidden_brands), so write it here and not in `aspects`. Recorded as set by your member id; a stated value wins over inferred and network ones. not_interested and category take a network node (dotted, from the taxonomy), private/<kind>/<value> or an item id; an entry that looks like a node but is not one is saved and answered in `warnings` (unknown_interest_node, with a suggestion). A list value may hold entries {value, weight, expiresAt, note} instead of plain strings; a list over its cap is truncated and answered in `warnings` (truncated), never rejected. `aspects` ({<aspect key>: value | null}, up to 100) is for aspects that have no preference name or cannot be stated as a preference, and for a person's correction of an aspect value: a value is stated at confidence 1 and never overwritten by an observed one, null means unknown (do not hold, derive or infer it); entries merge into the stored object and are removed with clear_preferences aspect=<key>. To add or remove a few entries use add_preference_entries and remove_preference_entries. `sizes` takes an array of {domain: shoes|footwear|tops|bottoms|dresses|outerwear, value, system?: us|uk|eu|fr|it|jp|au|intl|alpha|cm|in|mondopoint, scale?: mens|womens|kids|unisex}: an item of a garment domain is lifted only by a size of that domain, in any system, while `size` stays the flat list; an unknown domain or system is a 422 naming the allowed ones.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      values: { type: "object" },
      source: { type: "string", enum: ["stated", "inferred", "network"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      confirm: S.confirm,
    },
    ["subject", "values"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/preferences?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      put({
        values: a.values,
        ...(a.source ? { source: a.source } : {}),
        ...(typeof a.confidence === "number" ? { confidence: a.confidence } : {}),
      }),
    ),
};
