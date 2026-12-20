import { lookalikeQuery, mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md): aggregates over >= 50 similar past visitors, never ids. */
export const tool: Tool = {
  name: "lookalike_query",
  access: "read",
  toolset: "analytics",
  op: "POST /lookalike/query",
  description:
    "What visitors like this one went on to do: conversion (with lift over the base rate), AOV, LTV band, top categories/brands/sizes, next items, discount responsiveness, return and churn risk, channel and best send hour. Works for a first-time visitor from context alone (referrer, utm, userAgent, landingUrl, localHour, in-session events). Returns status insufficient_support, no_consent or index_building with no numbers when it cannot answer.",
  inputSchema: obj({
    orgId: S.org,
    context: {
      type: "object",
      description:
        'First request and session, e.g. {"utm":{"source":"tiktok","medium":"paid"},"landingUrl":"https://shop/dresses","localHour":21,"events":[{"type":"viewed","itemId":"sku1"}]}. What the landing page is about: landingItemId, landingCategory or landingOwner (resolved in that order, else landingUrl through the org URL map). Events: viewed, searched, added_to_cart, saved, offer_made, followed_owner (owner), filtered (category, priceMin, priceMax), each with optional brand and size',
    },
    anonymousId: S.str,
    accountId: S.str,
    consentPurposes: {
      ...strs,
      description:
        'The site\'s consent state, e.g. ["personalization_site"]; without it only non-personal context is used',
    },
    scope: { type: "string", enum: ["site", "network", "auto"] },
    outcomes: {
      ...strs,
      description:
        'Limit the answer, e.g. ["conversion","categories"]. Also next_attributes, price_band, condition, owners, engagement and attribute:attributes.<key> (at most 8 attribute: paths); these are site scope only. incentive_responsiveness is the use of each incentive type (coupon, cashback, free_shipping, ...) among the visitors that converted, over your base rate',
    },
    explain: { type: "boolean", description: "Top contributing dimensions" },
    group: {
      type: "object",
      description:
        'Only neighbours that are members of one group, {"id":"srv_1"}, or of the 5 other groups of a kind most like one, {"kind":"community","like":"srv_1"} ("servers like this one"). 422 group_too_small when the members are fewer than the neighbour count k (at least 50); 422 group_centroid_unavailable until the nightly job has written the centroid of `like`',
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/lookalike/query?${orgQuery(orgOf(a, c))}`,
      post({
        ...lookalikeQuery(a),
        ...(a.group && typeof a.group === "object" ? { group: a.group } : {}),
      }),
    ),
};
