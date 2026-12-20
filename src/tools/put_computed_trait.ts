import { json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const AGGS = [
  "count",
  "sum",
  "avg",
  "min",
  "max",
  "first",
  "last",
  "unique_count",
  "last_at",
  "most_frequent",
  "completeness",
];

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "put_computed_trait",
  access: "write",
  toolset: "people",
  op: "PUT /computed-traits",
  idempotent: true,
  description:
    "Define or change a computed trait (PUT /computed-traits): an aggregate (agg) of an event (event, filtered by where) over a window of 1 to 366 days. " +
    "Every aggregate but count and last_at needs property, the attribute path to aggregate (e.g. price.amount). agg completeness scores the share of `aspects` a person has an answer for and takes no event. " +
    "A new definition is backfilled from the events already stored: profiles show its value once the engine has loaded the definition on its next sync and the backfill has run, not at the moment of the call. " +
    "Changing a definition recounts it the same way. Audiences read it with a `computed` leaf.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      event: { type: "string", description: "The event name counted (not for completeness)" },
      where: {
        type: "array",
        maxItems: 20,
        items: { type: "object" },
        description: 'Event conditions, e.g. [{"path":"plan","op":"eq","value":"pro"}]',
      },
      property: { type: "string", description: "Attribute path to aggregate (not for count or last_at)" },
      agg: { type: "string", enum: AGGS },
      windowDays: { type: "integer", minimum: 1, maximum: 366 },
      aspects: {
        type: "array",
        minItems: 1,
        maxItems: 50,
        items: { type: "string" },
        description: "completeness only: the aspect keys the set counts",
      },
      unit: { type: "string", enum: ["person", "group"] },
      groupKind: { type: "string" },
      propertyId: { ...S.property, description: "Count only the events of this property" },
      source: { type: "string", enum: ["any", "live", "backfill"] },
      notify: {
        type: "array",
        maxItems: 8,
        items: { type: "object" },
        description: "[{op: gte|lte, value}]: write a computed_crossed change when the value crosses",
      },
    },
    ["name", "agg"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...def } = a;
    str(a, "name");
    str(a, "agg");
    return mgmt(c, `/computed-traits?${orgQuery(orgOf(a, c))}`, { method: "PUT", ...json(def) });
  },
};
