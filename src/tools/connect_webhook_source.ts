import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (MK-77). */
export const tool: Tool = {
  name: "connect_webhook_source",
  access: "write",
  toolset: "config",
  output: {
    type: "object",
    properties: {
      integration: { type: "string" },
      sourceKey: { type: "string" },
      ingestUrl: { type: "string", description: "Where the platform posts its webhooks" },
      secret: { type: "string", description: "The signing secret; shown once" },
    },
    required: ["integration", "sourceKey", "ingestUrl", "secret"],
  },
  description:
    "Connect a platform's own webhooks with a catalog webhook preset (POST /integrations): the generic " +
    "connector is registered with the preset's mapping (family wildcards such as listing.* and the " +
    "per-type subjects it defines), keys in `overrides` winning, and the answer holds the ingest URL to " +
    "register in the platform and the signing secret, shown once. `preset` is the id of a catalog entry " +
    "whose transports include 'webhook' (integrations_status with all=true lists them; a preset still " +
    "being verified against the platform is not listed and answers not_an_envelope_integration). The events carry the " +
    "source's purposes (default analytics).",
  inputSchema: obj(
    {
      orgId: S.org,
      preset: {
        type: "string",
        description: "Catalog id of a webhook preset, from the integrations catalog",
      },
      propertyId: { ...S.property, description: "The property the events land in" },
      sourceKey: {
        type: "string",
        description:
          "The platform's workspace, store or org id; it becomes ?source= on the ingest URL",
      },
      secret: {
        type: "string",
        description: "The signing secret the platform issued; generated when omitted",
      },
      purposes: { type: "array", items: { type: "string" } },
      overrides: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          'Mapping keys that replace the preset\'s, for example {"subject": "$.user.id"}',
      },
    },
    ["preset", "propertyId", "sourceKey"],
  ),
  run: (a, c) =>
    mgmt(c, `/integrations?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({
        orgId: orgOf(a, c),
        propertyId: str(a, "propertyId"),
        integration: str(a, "preset"),
        sourceKey: str(a, "sourceKey"),
        ...(a.secret !== undefined ? { secret: a.secret } : {}),
        ...(a.purposes !== undefined ? { purposes: a.purposes } : {}),
        ...(a.overrides !== undefined ? { mapping: a.overrides } : {}),
      }),
    }),
};
