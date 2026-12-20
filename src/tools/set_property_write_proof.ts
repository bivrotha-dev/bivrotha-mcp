import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "set_property_write_proof",
  access: "write",
  toolset: "config",
  op: "PATCH /properties/{id}",
  // visitor_token refuses every public-key write that has no valid token: it can stop a live app's events
  sensitiveWhen: (a) => a.writeProof === "visitor_token",
  preview: (a) =>
    `Require a visitor token on every public-key write of the property: calls without one are refused (writeProof "${String(a.writeProof)}").`,
  description:
    "Set what a property's public-key writes must prove (writeProof) and whether GET /v1/pixel accepts a request with " +
    "no Origin and no Referer (pixelWithoutOrigin, for email). writeProof: `origin` (default: the Origin must be an " +
    "allowed domain), `monitor` (as origin; writes that would fail under visitor_token are accepted with a receipt " +
    "warning and counted, so you can see what would break), `visitor_token` (every write needs a visitor token your " +
    "server minted with POST /v1/visitor-tokens, so native apps that send no Origin can write and a forged Origin is " +
    "not enough). Roll out in that order. Switching to visitor_token needs the user's confirmation (confirmationToken). " +
    "See docs/guides/app-write-proof.md.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      writeProof: { enum: ["origin", "monitor", "visitor_token"] },
      pixelWithoutOrigin: {
        type: "boolean",
        description:
          "true: accept GET /v1/pixel with neither Origin nor Referer (an <img> in an email)",
      },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
    return mgmt(c, `/properties/${enc(str(a, "propertyId"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
