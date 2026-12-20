import { list, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "lookup_profile",
  access: "read",
  toolset: "people",
  op: "GET /profiles",
  description:
    "Everything known about one subject (account id, anonymous id, or `ext:<namespace>:<id>` / `ext:<namespace>:<group>:<id>` for a person known only by an id of another system, answered with kind external) in an org: traits, interests, segments, scores, groups; ask for include aspects (each value with source, confidence and expiry) or affinities (aspects the person probably has, with via and relation) when you need them. Every active model is under predictions with a status (scored, or not_scored and why). " +
    "Narrow it with include (sections) and keys (globs); include computed.meta adds computedMeta: per computed trait its type, when it was computed, the window start and the first and last event it read; interests are the 50 strongest unless interestsLimit says more, " +
    "and `truncated` says when a list was cut. With at (an RFC 3339 time) it is the profile as it was then: traits, audiences, scores, " +
    "preferences, consent, interests and activity as of that time, inside the org's event retention window; flags, identities and " +
    "groups are left out and the answer carries `at`, `asOf` and `historical`. Use consent_status for consent.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      purpose: S.str,
      include: {
        ...strs,
        items: {
          type: "string",
          enum: [
            "traits",
            "preferences",
            "interests",
            "segments",
            "predictions",
            "flags",
            "consent",
            "activity",
            "identities",
            "computed",
            "computed.meta",
            "groups",
            "behavior",
            "milestones",
            "automation",
            "aspects",
            "affinities",
            "state",
            "freshness",
            "completeness",
            "follows",
            "risk_flags",
            "relations",
            "value",
            "referral",
          ],
        },
        description:
          "Sections to return; default all except freshness (when each part was last computed and when the next run is due; ask for it by name), completeness (the share of each named completeness set the person has answered) follows (the sellers, stores, brands and categories the person follows), risk_flags and relations (security data: values only with purpose security), referral (who referred the person and what the people they referred did; server reads only). An unknown name is a 400 that lists the valid ones.",
      },
      keys: {
        ...strs,
        description:
          "<section>[.<pattern>] globs split at the first dot, * matches any run; e.g. interest.private/brand/*, trait.apparel.*",
      },
      scope: {
        type: "string",
        enum: ["merged", "property"],
        description:
          "merged (default) reads the person as one profile; property reads only what one property's events built (needs property). Audiences, consent and flags do not change.",
      },
      property: {
        ...S.str,
        description:
          "Property id. Resolves anonymous ids as that property's, applies its network allow/block lists and evaluates its flags; it does not filter (use scope=property for that).",
      },
      traitProperty: {
        ...S.str,
        description:
          "Property id: read each trait as that property holds it (its own value, including one written for that property only, else the newest org-wide value). Each trait names the property its value came from in propertyId; with explain, traitsExplain.<key>.byProperty lists every property's value. Without it the read is org-wide and leaves out values written for one property only.",
      },
      scopeProperty: {
        ...S.str,
        description:
          "Property id (MK-5): read the person as that property sees it (what its events built), whatever property resolved the subject. Needs no `scope`; an id that is not a property of the org is 400 unknown_property.",
      },
      interestContext: {
        type: "string",
        enum: ["buy", "sell", "source", "all"],
        description:
          "Which interests to list (MK-6): buy (default, the person's taste), sell or source (what they list or source, first-party only) or all. Each interest says its context.",
      },
      explain: {
        anyOf: [{ type: "boolean" }, { const: "display" }],
        description:
          'true adds why each value is there (PRO-4). "display" returns one sentence per value (reasonText, reasonCode) and no evidence: text safe to show to the person (MK-98).',
      },
      locale: {
        type: "string",
        description:
          "With explain display: the language of reasonText (en, es, fr, de, it, pt, nl, ja; default en)",
      },
      explainLocale: {
        type: "string",
        description:
          "With explain true: also reasonText and reasonKind on each explained value, in this locale (PF-103)",
      },
      explainAfter: {
        type: "string",
        description:
          "With explain true and keys naming exactly one interest (interest.<node>): the evidence rows after this cursor (explainMath.next of the last page, PF-101)",
      },
      explainLimit: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        description:
          "With explain true and one interest in keys: rows of one page of evidence (default 20)",
      },
      at: {
        type: "string",
        description:
          "RFC 3339 time: read the profile as it was then (not in the future, inside the retention window). Cannot be combined with explain.",
      },
      class: {
        ...strs,
        items: { type: "string", enum: ["A", "B", "C"] },
        description:
          "Only the traits of these signal classes: A intrinsic (seen on the request), B contributed (sent by the org or the person), C derived (computed by the platform). Every trait names its class and basis.",
      },
      interestsLimit: {
        type: "integer",
        minimum: 1,
        maximum: 500,
        description: "At most this many interests (default 50)",
      },
      interestsMinScore: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description: "Only interests scoring at least this",
      },
      interestsPrefix: {
        ...strs,
        description:
          "Only interests whose node starts with one of these (at most 10), e.g. private/brand/",
      },
      lastEventsLimit: {
        type: "integer",
        minimum: 0,
        maximum: 50,
        description: "How many recent events (default 10)",
      },
      minConfidence: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description:
          "Leave out every trait, aspect, preference, interest and affinity held below this confidence now, after decay (PF-121). A stated value is 1 and never decays; an observed one halves every half-life. The answer echoes minConfidence.",
      },
      set: {
        type: "string",
        pattern: "^[a-z][a-z0-9_]{0,63}$",
        description:
          "Read one installed set of computed traits (MK-92), for example listing_priors or conversation_signals: the computed section with only the traits named <set>_*, one cheap read. The set must be installed (install_computed_trait_set).",
      },
      afterEvent: {
        type: "string",
        description:
          "An event id from a track call: wait until it is processed, so the profile includes it (read your own write, PF-7)",
      },
      waitMs: {
        type: "integer",
        minimum: 0,
        maximum: 2000,
        description: "With afterEvent: the longest wait in ms (default 500)",
      },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        purpose: opt(a, "purpose"),
        include: list(a, "include"),
        keys: list(a, "keys"),
        explain: a.explain === "display" ? "display" : a.explain === true ? "1" : undefined,
        locale: opt(a, "locale"),
        explainLocale: opt(a, "explainLocale"),
        explainAfter: opt(a, "explainAfter"),
        explainLimit: num(a, "explainLimit"),
        scope: opt(a, "scope"),
        property: opt(a, "property"),
        at: opt(a, "at"),
        traitProperty: opt(a, "traitProperty"),
        scopeProperty: opt(a, "scopeProperty"),
        interestContext: opt(a, "interestContext"),
        class: list(a, "class"),
        "interests.limit": num(a, "interestsLimit"),
        "interests.minScore": num(a, "interestsMinScore"),
        "interests.prefix": list(a, "interestsPrefix"),
        "lastEvents.limit": num(a, "lastEventsLimit"),
        minConfidence: num(a, "minConfidence"),
        set: opt(a, "set"),
        afterEvent: opt(a, "afterEvent"),
        waitMs: opt(a, "afterEvent") ? num(a, "waitMs") : undefined,
      })}`,
    ),
};
