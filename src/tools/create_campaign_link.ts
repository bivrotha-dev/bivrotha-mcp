import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-57). */
export const tool: Tool = {
  name: "create_campaign_link",
  access: "write",
  toolset: "analytics",
  op: "POST /links",
  preview: (a) =>
    `mint a campaign link for the ${String(a.touchType)} touch ${String(a.touchId)}: any event whose page URL carries its ?bv_ref= records that touch`,
  description:
    "Mint a campaign link (POST /links; property.manage): a ref that names a declared touch type (touchType) and an id (touchId: a partner, a giveaway, a creator, a placement, never a person). Any event whose page URL carries ?bv_ref=<ref>, sent by a browser or by a server with context.pageUrl, records that touch with the type's lookback (needs a measurement or advertising purpose on the event; one touch per person and link a day). Give destinationUrl and the answer's `url` is it with bv_ref added. Optional: campaign, meta (up to 20 string keys; reports group by one with groupBy=meta.<key>), propertyId, expiresAt (the ref never expires without it), ref (your own, 6-64 characters of A-Z a-z 0-9 _ . ~ -; 409 when taken; default 12 random characters). 422 unknown_touch_type when the type is not declared (put_touch_type first). A ref names a campaign, never a person: do not mint a ref per person.",
  inputSchema: obj(
    {
      orgId: S.org,
      touchType: { type: "string", description: "A declared touch type" },
      touchId: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description: "The partner, giveaway, creator or placement; never a person",
      },
      campaign: { type: "string", maxLength: 256 },
      meta: {
        type: "object",
        additionalProperties: { type: "string", maxLength: 256 },
        description: "Up to 20 string keys",
      },
      propertyId: S.property,
      destinationUrl: {
        type: "string",
        format: "uri",
        description: "http(s) URL the link lands on",
      },
      expiresAt: { type: "string", format: "date-time" },
      ref: { type: "string", pattern: "^[A-Za-z0-9_.~-]{6,64}$" },
    },
    ["touchType", "touchId"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/links?${orgQuery(orgOf(a, c))}`, { method: "POST", ...json(body) });
  },
};
