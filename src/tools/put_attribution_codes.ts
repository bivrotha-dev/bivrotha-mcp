import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-59). */
export const tool: Tool = {
  name: "put_attribution_codes",
  access: "write",
  toolset: "analytics",
  op: "PUT /analytics/attribution/codes",
  preview: (a) =>
    `map ${Array.isArray(a.codes) ? a.codes.length : 1} coupon code(s) to touches: an event that carries one records that touch with no click`,
  description:
    "Map coupon or promotion codes to touches (PUT /analytics/attribution/codes; property.manage): each code names a declared touch type and an id (a creator, a partner), so an event that carries the code in coupon or coupons (any case) records that touch at its own time and a conversion that carries it is credited with no click. Give one code (code, touchType, touchId, campaign?, expiresAt?) or up to 1000 in `codes`; a code is replaced as a whole and names exactly one touch. 422 unknown_touch_type when a type is not declared. A shared code credits every use to one partner by design; a code typed by someone who also clicked yields two touches (query_analytics source=code isolates them). Never use a code that holds personal data: coupon is a queryable dimension.",
  inputSchema: obj({
    orgId: S.org,
    code: { type: "string", minLength: 1, maxLength: 128 },
    touchType: S.str,
    touchId: { type: "string", minLength: 1, maxLength: 256 },
    campaign: { type: "string", maxLength: 256 },
    expiresAt: { type: ["string", "null"], format: "date-time" },
    codes: {
      type: "array",
      minItems: 1,
      maxItems: 1000,
      items: {
        type: "object",
        properties: {
          code: { type: "string", minLength: 1, maxLength: 128 },
          touchType: { type: "string" },
          touchId: { type: "string", minLength: 1, maxLength: 256 },
          campaign: { type: "string", maxLength: 256 },
          expiresAt: { type: ["string", "null"], format: "date-time" },
        },
        required: ["code", "touchType", "touchId"],
      },
    },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/analytics/attribution/codes?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
