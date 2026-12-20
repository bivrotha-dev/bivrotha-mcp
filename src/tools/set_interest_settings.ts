import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const weight = { type: "number", minimum: 0, maximum: 20 };
const days = { type: "integer", minimum: 1, maximum: 3650 };

/** Group: profiles. */
export const tool: Tool = {
  name: "set_interest_settings",
  access: "write",
  toolset: "people",
  op: "PUT /interests/settings",
  idempotent: true,
  preview: (a) =>
    `change how interests are built (${Object.keys(a)
      .filter((k) => k !== "orgId")
      .join(", ")}); fields left out keep their value`,
  description:
    "Set how the org's interests are built (PUT /interests/settings), a merge-patch: a field left " +
    "out keeps its value, null puts it back to the default, and in the two maps (`eventWeights`, " +
    "`halfLifeDays`) a key set to null is removed. `eventWeights` is `{<event name>: 0..20}` (0 " +
    "builds no interest); `halfLifeDays` is `{<private kind>: days}`; `purchaseEvents` names the " +
    "purchase events; `afterPurchase` is `[{node, mode: boost|neutral|satisfied, days?, boost?}]` " +
    "(satisfied needs days 1..365: the interest is left out of recommendations that long); " +
    "`interestAttributes` is `[{attribute, kind?, bands?, weight?}]` (at most 12; numbers with " +
    "`bands` become price-style ranges; `size` and sensitive terms are refused with 422). " +
    "Audited as interests.settings.",
  inputSchema: obj({
    orgId: S.org,
    eventWeights: {
      type: ["object", "null"],
      additionalProperties: { type: ["number", "null"], minimum: 0, maximum: 20 },
    },
    defaultEventWeight: weight,
    halfLifeDays: {
      type: ["object", "null"],
      additionalProperties: { type: ["integer", "null"], minimum: 1, maximum: 3650 },
    },
    defaultPrivateHalfLifeDays: days,
    purchaseEvents: { type: "array", minItems: 1, maxItems: 20, items: { type: "string" } },
    afterPurchase: {
      type: "array",
      maxItems: 200,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["node", "mode"],
        properties: {
          node: { type: "string" },
          mode: { type: "string", enum: ["boost", "neutral", "satisfied"] },
          days: { type: "integer", minimum: 1, maximum: 365 },
          boost: { type: "number", minimum: 1, maximum: 20 },
        },
      },
    },
    defaultAfterPurchase: { type: "string", enum: ["boost", "neutral"] },
    interestAttributes: {
      type: "array",
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["attribute"],
        properties: {
          attribute: { type: "string" },
          kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
          bands: { type: "array", minItems: 1, maxItems: 10, items: { type: "number" } },
          weight,
        },
      },
    },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/interests/settings?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
