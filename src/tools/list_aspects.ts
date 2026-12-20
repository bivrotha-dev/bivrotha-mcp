import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** The fields `compact: true` keeps: what an agent needs to decide and to send a value. */
const COMPACT =
  "key,type,values,unit,cardinality,sources,sensitivity,purposes,halfLifeDays,enabled";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspects",
  access: "read",
  toolset: "events",
  op: "GET /aspects",
  description:
    "Standard aspects (what a profile can say about a person, e.g. demographics.age_band) with this " +
    "org's overrides and the org's own aspects, named x.<name> (GET /aspects). To find an aspect by meaning use search_aspects. Filters (each a " +
    "comma list = any of): domain, sensitivity (standard, personal, sensitive, special), type " +
    "(enum, multi_enum, boolean, ...), sources (declared, observed, inferred, derived, third_party, " +
    "system, measured), purposes (what this org may use it for after overrides, e.g. advertising), " +
    "pii (none, indirect, direct), subjectKind (group keeps the aspects a group can hold as a trait; person or group), origin (standard or org: keeps one side), computed (rule: the platform " +
    "computes it from other aspects, see rule {name, inputs, args}; event: a standard event fills it, " +
    "see filledFrom; none: you send it); booleans explicitConsent, overridden, enabled, auto " +
    "(only the aspects a standard event fills with no set-up); fedBy=interest keeps the affinity aspects that are read-only projections of the interests. search is a plain " +
    "substring over key, label, description, aliases, synonyms and enum values. sort is key, domain, " +
    "label, type, cardinality, pii, sensitivity, category or halfLifeDays (- for descending). " +
    "fields keeps only some fields of each item (comma list); compact: true keeps the ones that " +
    "decide what to send (key, type, values, unit, cardinality, sources, sensitivity, purposes, " +
    "halfLifeDays, enabled); relations: true adds each item's relations. Page with cursor (or all: " +
    "true for every page). GET /aspects/domains lists the domains.",
  inputSchema: obj({
    orgId: S.org,
    search: S.str,
    domain: S.str,
    type: S.str,
    sensitivity: S.str,
    origin: { type: "string", enum: ["standard", "org"] },
    sources: S.str,
    purposes: S.str,
    pii: S.str,
    computed: S.str,
    auto: { type: "boolean" },
    subjectKind: { type: "string", enum: ["person", "group"] },
    explicitConsent: { type: "boolean" },
    overridden: { type: "boolean" },
    enabled: { type: "boolean" },
    fedBy: { type: "string", enum: ["interest"] },
    fields: S.str,
    compact: { type: "boolean" },
    relations: { type: "boolean" },
    sort: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) => {
    const flag = (k: string) => (typeof a[k] === "boolean" ? String(a[k]) : undefined);
    return listPages(
      c,
      "/aspects",
      orgQuery(orgOf(a, c), {
        search: opt(a, "search"),
        domain: opt(a, "domain"),
        type: opt(a, "type"),
        sensitivity: opt(a, "sensitivity"),
        origin: opt(a, "origin"),
        sources: opt(a, "sources"),
        purposes: opt(a, "purposes"),
        pii: opt(a, "pii"),
        computed: opt(a, "computed"),
        filled: a.auto === true ? "auto" : undefined,
        subjectKind: opt(a, "subjectKind"),
        explicitConsent: flag("explicitConsent"),
        overridden: flag("overridden"),
        enabled: flag("enabled"),
        fedBy: opt(a, "fedBy"),
        fields: opt(a, "fields") ?? (a.compact === true ? COMPACT : undefined),
        relations: a.relations === true ? "1" : undefined,
        sort: opt(a, "sort"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    );
  },
};
