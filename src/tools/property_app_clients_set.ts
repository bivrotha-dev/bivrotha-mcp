import { enc, mgmt, obj, orgOf, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "property_app_clients_set",
  access: "write",
  toolset: "config",
  op: "PUT /properties/{id}/app-clients",
  idempotent: true,
  preview: (a) =>
    `Set the property's native apps to ${Array.isArray(a.clients) ? a.clients.length : 0} and its app write mode to "${String(a.mode)}".`,
  description:
    "Register the native apps of a property and say what a public-key call with no Origin must prove. " +
    "mode: `open` (nothing; apps are as easy to impersonate as before), `visitor_token` (every write carries " +
    "a visitor token minted for its anonymous id; the default for new properties) or `attested` (every call " +
    "carries an app token issued after the platform attested the install). `clients` is the whole list: " +
    "{platform: ios|android|other, appId, attestation?: {provider: ios_attest|android_integrity, teamId?, credential?}}. " +
    "A credential (the android service account key) is sealed and never shown again; leave it out to keep the stored one. " +
    "A prod property needs confirm: true (sent as x-confirm-environment: prod).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      mode: { enum: ["open", "visitor_token", "attested"] },
      clients: {
        type: "array",
        maxItems: 20,
        items: obj(
          {
            id: S.str,
            platform: { enum: ["ios", "android", "other"] },
            appId: S.str,
            attestation: obj(
              {
                provider: { enum: ["ios_attest", "android_integrity"] },
                teamId: S.str,
                credential: S.str,
              },
              ["provider"],
            ),
          },
          ["platform", "appId"],
        ),
      },
      confirm: S.confirm,
    },
    ["propertyId", "mode"],
  ),
  run: async (a, c) => {
    const { orgId: _o, propertyId, confirm, ...body } = a;
    return mgmt(
      c,
      `/properties/${enc(str(a, "propertyId") ?? String(propertyId))}/app-clients`,
      put({ orgId: orgOf(a, c), clients: [], ...body }),
      confirm === true ? { "x-confirm-environment": "prod" } : {},
    );
  },
};
