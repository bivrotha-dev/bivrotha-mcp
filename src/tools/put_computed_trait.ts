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
  "top_k",
  "ratio",
  "expr",
  "first_at",
  "days_since_last",
  "distinct_days",
  "formula",
];

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "put_computed_trait",
  access: "write",
  toolset: "people",
  op: "PUT /computed-traits",
  idempotent: true,
  description:
    "Define or change a computed trait (PUT /computed-traits): an aggregate (agg) of an event (event, filtered by where) over a window of 1 to 366 days (windowDays null, or 0, is the lifetime: every event since the trait was defined, history included; unique_count, most_frequent and top_k work over it too). " +
    "events (1 to 10 names) counts several events together in place of event. first_at, days_since_last (whole days since the last event) and distinct_days (days with an event) take no property. " +
    'agg formula takes only formula: + - * / and parentheses over the names of other number traits (e.g. "sales_30d / listings_30d"), no event, window or other setting; it has no value while a trait it reads has none, and a trait a formula reads cannot be deleted. ' +
    "A most_frequent trait is text: audiences compare it with eq, ne, in, contains and exists. " +
    "Every other aggregate but count and last_at needs property, the attribute path to aggregate (e.g. price.amount). agg completeness scores the share of `aspects` a person has an answer for and takes no event. " +
    "groupBy makes count, sum, avg, min or max per value of an event field (read as `<name>.<key>`, at most maxKeys, default 20); agg top_k lists the k most frequent values of property; agg ratio takes ratio {numerator, denominator}, two other traits, and no event. " +
    "A sum, avg, min, max, first or last over a money amount never adds two currencies: with several in the window it has no value unless currency pins one (convert: true also converts the others, approximately). " +
    "A new definition is backfilled from the events already stored: profiles show its value once the engine has loaded the definition on its next sync and the backfill has run, not at the moment of the call. " +
    "Changing a definition recounts it the same way. Audiences read it with a `computed` leaf. " +
    "window replaces windowDays: {type: calendar_month} counts the month so far, {type: period, start_trait} counts since the date a trait holds (a billing period start), {type: rolling, days}; counted in UTC day buckets, so at most 366 days back. " +
    "agg expr takes expr, a formula over other computed traits and `trait:<path>` values (`used / trait:limits.crossposts`, days_until(trait:billing.period_end), min, max) and no event; a missing operand or a zero divisor gives no value, never 0. aspect also writes the value to a number, ratio or score aspect.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", pattern: "^[a-z][a-z0-9_]{0,63}$" },
      event: {
        type: "string",
        description: "The event name counted (not for completeness, ratio or formula)",
      },
      events: {
        type: "array",
        minItems: 1,
        maxItems: 10,
        items: { type: "string" },
        description:
          "Count the events of these names together, instead of event ('*' stands alone)",
      },
      formula: {
        type: "string",
        maxLength: 256,
        description:
          "agg formula only: + - * / and parentheses over trait names, at most 10 traits",
      },
      where: {
        type: "array",
        maxItems: 20,
        items: { type: "object" },
        description: 'Event conditions, e.g. [{"path":"plan","op":"eq","value":"pro"}]',
      },
      property: {
        type: "string",
        description: "Attribute path to aggregate (not for count or last_at)",
      },
      agg: { type: "string", enum: AGGS, description: "Omit for a formula trait (give formula)" },
      windowDays: {
        type: ["integer", "null"],
        minimum: 0,
        maximum: 366,
        description: "Days 1 to 366; null (or 0) = lifetime",
      },
      window: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["rolling", "calendar_month", "period"] },
          days: { type: "integer", minimum: 1, maximum: 366 },
          utc_offset_minutes: { type: "integer", minimum: -840, maximum: 840 },
          start_trait: { type: "string", description: "period: the trait holding the start date" },
        },
        required: ["type"],
        description: "Instead of windowDays: the month so far, since a date trait, or rolling days",
      },
      expr: { type: "string", maxLength: 512, description: "agg expr only: the formula" },
      aspect: {
        type: "string",
        description: "Also write the value to this number, ratio or score aspect",
      },
      groupBy: {
        type: "string",
        description: "Event field whose value is the key (count, sum, avg, min, max)",
      },
      maxKeys: {
        type: "integer",
        minimum: 1,
        maximum: 50,
        description: "Keys kept with groupBy, default 20",
      },
      k: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        description: "top_k: values reported, default 5",
      },
      ratio: {
        type: "object",
        properties: { numerator: { type: "string" }, denominator: { type: "string" } },
        required: ["numerator", "denominator"],
        description: "agg ratio only: the two traits to divide",
      },
      currency: {
        type: "string",
        pattern: "^[A-Z]{3}$",
        description: "Keep only amounts in this currency",
      },
      convert: {
        type: "boolean",
        description: "With currency: convert other currencies at the rate of the day of each event",
      },
      net: {
        type: "boolean",
        description:
          "Net of refunds: refunds are taken off the amount of their purchase (sum, avg, min, max, first, last over a property)",
      },
      propertyIds: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: S.property,
        description: "Count only the events of these properties (not with propertyId)",
      },
      sourceNames: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: { type: "string" },
        description: "Count only the events these sources sent (the source name of the credential)",
      },
      aspect: {
        type: "string",
        description:
          "Standard aspect key to fill with the result as a derived value; its type must fit the aggregate",
      },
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
        description:
          "[{op: gte|lte, value}]: write a computed_crossed change when the value crosses",
      },
    },
    ["name"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...def } = a;
    str(a, "name");
    if (a.formula === undefined) str(a, "agg");
    return mgmt(c, `/computed-traits?${orgQuery(orgOf(a, c))}`, { method: "PUT", ...json(def) });
  },
};
