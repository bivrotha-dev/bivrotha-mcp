import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations (RC-48). */
export const tool: Tool = {
  name: "recommend_batch",
  access: "read",
  toolset: "audiences",
  op: "POST /recommend/batch",
  description:
    "Several recommendation rails in one call: POST /recommend/batch. The person (subject, purpose, seenIds, context, consent) is stated once; `requests` is one to ten rails, each a recommend body (slot or catalog + strategy, limit, filters, rules, fallbacks, minItems, topUp, ...). One call is one lookup however many rails it holds. dedupe: true runs the rails in order and keeps an item in the first rail that picks it. `results` has one entry per rail, in order: the rail's answer, or {error, message, fields} when that rail alone was refused (the other rails still answer). A rail that sends subject, purpose, seenIds, context or consent is refused by name.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: {
        type: "string",
        description: "The id sent as the event subject; omit for non-personal results",
      },
      purpose: { type: "string", description: "e.g. recommendations or personalization" },
      seenIds: { type: "array", items: { type: "string" }, maxItems: 1000 },
      dedupe: {
        type: "boolean",
        description: "Run the rails in order; an item appears only in the first rail that picks it",
      },
      context: {
        type: "object",
        description: "Lookalike rails only: the visitor's first request and session",
      },
      consent: {
        type: "object",
        description: "Lookalike rails only: {purposes: string[]}",
        properties: { purposes: { type: "array", items: { type: "string" }, maxItems: 32 } },
      },
      requests: {
        type: "array",
        minItems: 1,
        maxItems: 10,
        description:
          "The rails, in order. Each is a recommend body: slot, catalog, strategy, itemId, limit, filters, rules, fallbacks, minItems, topUp, ...",
        items: { type: "object" },
      },
    },
    ["requests"],
  ),
  run: (a, c) => {
    const { orgId: _org, ...body } = a;
    return mgmt(c, `/recommend/batch?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
