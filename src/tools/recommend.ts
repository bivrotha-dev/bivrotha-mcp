import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "recommend",
  access: "read",
  toolset: "audiences",
  op: "POST /audiences/recommend",
  description:
    "Rank catalog items for a subject: POST /recommend, the one recommend body (docs/recommendations.md). Name a slot, or a catalog and a strategy; candidateIds re-ranks ids you already have. Strategies: for_you, similar, bought_together, viewed_together, trending, new_for_you, recently_viewed, popular_in_segment, back_in_stock, price_dropped, popular, newest, recently_updated, lookalike. Any other field of the body (filters, rules, weights, personalWeight, seenIds, candidates, fields, ...) is passed through. An agent caller (actor.kind agent, staff, system or automation) is answered without the subject's recently viewed items. Returns items with reason codes, a recId and the strategy used.",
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
        "for_you, similar, bought_together, viewed_together, trending, new_for_you, recently_viewed, popular_in_segment, back_in_stock, price_dropped, popular, newest, recently_updated or lookalike",
    },
    itemId: { type: "string", description: "Anchor for similar, viewed_together, bought_together" },
    candidateIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
    seenIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    purpose: { type: "string", description: "e.g. recommendations or personalization" },
    context: {
      type: "object",
      description:
        "Lookalike strategy only: the visitor's first request and session (referrer, utm {source, medium, campaign}, userAgent, landingUrl, localHour 0-23, events[<=50])",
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
          description: "Who is asking; any kind but person is answered without the subject's recently viewed items",
        },
        id: { type: "string", description: "e.g. the agent's name" },
      },
      ["kind"],
    ),
    consent: {
      type: "object",
      description:
        "Lookalike strategy only: {purposes: string[]}; personalization_site lets the lookalike use the visitor's personal dimensions",
      properties: { purposes: { type: "array", items: { type: "string" }, maxItems: 32 } },
    },
  }),
  run: (a, c) => {
    const { orgId: _org, ...body } = a;
    return mgmt(c, `/recommend?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
