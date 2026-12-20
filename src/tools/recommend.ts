import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "recommend",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/recommend",
  description:
    "Rank catalog items for a subject: POST /recommend, the one recommend body (docs/recommendations.md). Name a slot, or a catalog and a strategy; candidateIds re-ranks ids you already have. Strategies: next_best (a catalog of kind actions: the actions the subject is eligible for and has not done, by the observed lift of taking them on their goal; items carry expectedLift once 50 people took them; the default there, a 400 on a catalog of items), for_you, similar, bought_together, viewed_together, trending, new_for_you, recently_viewed, popular_in_segment, back_in_stock, price_dropped, popular, newest, recently_updated, lookalike, from_followed (new items from the owners the subject follows), ending_soon (items whose availableUntil is within 72 hours, soonest end first), more_from_owner (the other items of the anchor's owner), bundle_with (more from the one owner of itemId or of most of cartItemIds; no subject needed), visually_similar (the items whose vector is closest to itemId's, or to `vector` {space?, values?, text?}: values is a photo's vector of exactly the space's dimension, text a phrase for a computed space; a catalog without the space or an anchor without a vector answers as similar with fallback no_vector), for_query (text search over `query`, widened by taxonomy; reason query_match; fallback no_match when nothing matches), saved_search_matches (items that matched the subject's saved searches since `since`, an RFC 3339 time, default 14 days back; `savedSearchIds` limits it to some searches; reason saved_search with the search id as reason.value; send the answer's `nextSince` as `since` next time; only searches with alerts other than never are matched), complements (alias complete_the_look or goes_with: items of the categories that go with the anchor's, from PUT /catalogs/complements or learned from purchases, compatible by department and size; none found answers as bought_together with fallback no_complements; rules.complements.weights {price, style, owner, coBuy} tunes it). weights.vectors {space: 0..1} adds a space's cosine to similar; rules.vectorBlend (0..1, default 0.3) lifts for_you and new_for_you with the person's recent items. One member per variation group (items sharing groupId) is returned unless rules.collapse is none; `locale` also picks the item translations. itemIds (up to 50 anchors, each an id or {id, weight}) replaces itemId; rules.explore {share 0..0.5} mixes in catalog items the strategy did not rank (reason exploration). rules.diversity is one {field, max, minGap} or a list of up to 5: max is a hard cap per value, minGap keeps that many items between two of one value (best effort). A slot with an exposure rule answers `exposure` {field, capped, explored}: the owners or brands held back for their share of impressions and the items exploration added. filters take `conditions`, `sizes` (with `sizeSystem`), `colors`, `materials`, `departments` and `genders` (any-of), and rules and `fields` name the item fields (condition, size, sizeSystem, color, material, department, gender). `filters.channels` (at most 20 slugs) keeps the items listed on one of those channels (an item with no offers never matches; with inStock, an available offer) and each item carries `offer`, the matching listing: read its price and url rather than the item's own; `fields` may list `offer` and `offers`. Any other field of the body (filters, rules, weights, personalWeight, seenIds, candidates, fields, ...) is passed through. An agent caller (actor.kind agent, staff, system or automation) is answered without the subject's recently viewed items. `simulate` ranks for a made-up person (no consent check, no stored profile, nothing logged) on a dev or test-mode property, to build and test before there is traffic; a live property answers 403 simulate_not_allowed. Returns items with reason codes (reason.anchor names the item a reason points at, reason.field and reason.value what a stated preference matched), a recId and the strategy used (strategy none: the subject is in a holdout variant and items is empty). `explain` (true) and `whyNot` (item ids) account for the ranking: the stage counters, each item's score by term and the rules that moved it, and for every id named the stage that left it out (not_in_catalog, not_a_candidate, filtered, excluded, sensitive, no_signal, diversity, limit) or its position; a viewed or purchased cause is named only when the subject's consent allowed it to be read.",
  inputSchema: obj({
    orgId: S.org,
    subject: {
      type: "string",
      description: "The id sent as the event subject; omit for non-personal results",
    },
    slot: { type: "string", description: "A slot from PUT /catalogs/slots" },
    catalog: { type: "string" },
    strategy: {
      type: "string",
      description:
        "for_you, similar, bought_together, viewed_together, trending, new_for_you, recently_viewed, popular_in_segment, back_in_stock, price_dropped, popular, newest, recently_updated, lookalike, from_followed, ending_soon, more_from_owner, bundle_with, visually_similar, for_query, complements or saved_search_matches (new items matching the subject's saved searches; see the tool description)",
    },
    itemId: {
      type: "string",
      description:
        "Anchor for similar, viewed_together, bought_together, more_from_owner, bundle_with",
    },
    itemIds: {
      type: "array",
      maxItems: 50,
      description: "Several anchors, each an item id or {id, weight}; not with itemId",
      items: {
        oneOf: [
          { type: "string" },
          {
            type: "object",
            required: ["id"],
            properties: { id: { type: "string" }, weight: { type: "number", exclusiveMinimum: 0 } },
          },
        ],
      },
    },
    cartItemIds: {
      type: "array",
      items: { type: "string" },
      maxItems: 100,
      description:
        "bundle_with: the items in the cart; the bundle is of the owner of itemId, else the owner most of them share",
    },
    candidateIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
    seenIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    locale: {
      type: "string",
      description:
        "The language of reason.text (en, es, fr, de, it, pt, nl, ja; a tag such as pt-BR reads as pt); the org's own explanation texts apply. Default: the English reason texts. It also picks the item's translations: the exact tag, else the language, else the item's own title, url and image.",
    },
    purpose: { type: "string", description: "e.g. recommendations or personalization" },
    context: {
      type: "object",
      description:
        "The visitor's first request and session (referrer, utm {source, medium, campaign}, userAgent, landingUrl, landingCategory, landingItemId, landingOwner, localHour 0-23, events[<=50] of {type: viewed|searched|added_to_cart|saved|offer_made|followed_owner|filtered, itemId, query, owner, category, brand, size, priceMin, priceMax}). The lookalike strategy needs it for a visitor with no subject; for_you, new_for_you and re-rank (candidateIds) read events as the current visit (reason session, rules.sessionBlend 0..1 default 0.6)",
    },
    simulate: {
      type: "object",
      description:
        "A made-up person instead of a stored one: {interests: {<taxonomy node>: weight 0..1}, preferences: {brand, size, hidden_brands, not_interested: string[]}, viewed: ids, purchased: ids}. {} is a consented person with no signal (cold start). Answer has simulated true and a recId starting sim_. Dev and test-mode properties only; not with session.persist or wearer.",
      properties: {
        interests: {
          type: "object",
          additionalProperties: { type: "number", minimum: 0, maximum: 1 },
        },
        preferences: { type: "object" },
        viewed: { type: "array", items: { type: "string" }, maxItems: 100 },
        purchased: { type: "array", items: { type: "string" }, maxItems: 100 },
      },
    },
    similarity: {
      type: "object",
      description:
        "Tunes the similar strategy (RC-61): weights {field: -1..5} (taxonomy, category, brand, owner, price, attributes, department, gender, size, condition, color, material, attributes.<key>; negative is a penalty; unnamed fields keep their defaults), mustMatch [fields a candidate must share with the anchor; size compares through the size conversion table], priceScale (default 2). A request's own similarity wins. The answer's similarityIgnored lists the mustMatch fields the anchor lacks; reason.matched names the weighted fields that matched.",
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
        "Paid candidates placed at fixed positions among the organic items (RC-69): {candidates: [{id, bid}] (at most 200), positions: [1-based, at most 10], minRelevance (default 0.3), max}. A candidate passes the filters and reaches minRelevance (its score over the best organic score); placed items have sponsored true and reason code sponsored. The answer's sponsored block says what was placed and why others were dropped. rules.fatigue {after, withinDays, weight, exclude} demotes or leaves out items shown too often without a click (needs impression memory; else warnings has fatigue_inactive).",
      properties: {
        candidates: {
          type: "array",
          maxItems: 200,
          items: {
            type: "object",
            required: ["id"],
            properties: { id: { type: "string" }, bid: { type: "number", minimum: 0 } },
          },
        },
        positions: { type: "array", maxItems: 10, items: { type: "integer", minimum: 1 } },
        minRelevance: { type: "number", minimum: 0, maximum: 1 },
        max: { type: "integer", minimum: 1, maximum: 10 },
      },
    },
    links: {
      description:
        "true, or {onUnavailable: similar|original, fallbackUrl (https), ttlDays 1-90, image}: every item gets a clickUrl (and imageUrl) for an email or message; followed, it records the click and goes to the item, or to a similar one when it has sold (RC-91). limit at most 100.",
      oneOf: [
        { type: "boolean" },
        {
          type: "object",
          properties: {
            onUnavailable: { enum: ["similar", "original"] },
            fallbackUrl: { type: "string" },
            ttlDays: { type: "integer", minimum: 1, maximum: 90 },
            image: { type: "boolean" },
          },
        },
      ],
    },
    actor: obj(
      {
        kind: {
          enum: ["person", "staff", "system", "automation", "agent"],
          description:
            "Who is asking; any kind but person is answered without the subject's recently viewed items",
        },
        id: { type: "string", description: "e.g. the agent's name" },
      },
      ["kind"],
    ),
    explain: {
      type: "boolean",
      description:
        "true adds explain to the answer and to every item: stages {head, signal, afterFilters, scored, afterDiversity, returned}, strategiesTried, consent, and per item base, final, components and rules. For a server credential only.",
    },
    whyNot: {
      type: "array",
      maxItems: 100,
      items: { type: "string" },
      description:
        "Item ids to account for: the answer's whyNot gives, for each, {id, stage, detail}: the stage that left it out or returned with its position.",
    },
    consent: {
      type: "object",
      description:
        "{purposes: string[]}: the visitor's banner state. personalization_site lets the lookalike use the visitor's personal dimensions; with no subject the current visit of for_you is read only when it holds recommendations, personalization or personalization_site (else fallback no_consent)",
      properties: { purposes: { type: "array", items: { type: "string" }, maxItems: 32 } },
    },
  }),
  run: (a, c) => {
    const { orgId: _org, ...body } = a;
    return mgmt(c, `/recommend?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
