import { mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "create_key",
  access: "write",
  toolset: "keys",
  op: "POST /keys",
  description:
    "Issue a server key (bvk_) for a property. The secret is returned once: store it in a secret manager, never in code or chat logs.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      expiresInDays: { type: "integer", minimum: 1, maximum: 365 },
      scopes: {
        type: "array",
        items: {
          type: "string",
          enum: [
            "full",
            "ingest",
            "read",
            "read:features",
            "read:recommend",
            "read:segments",
            "read:audiences",
            "consent:write",
            "consent:read",
            "erase",
            "identity:write",
            "profiles:lookup",
            "events:correct",
            "write:catalog",
          ],
        },
        description:
          'Permission scopes (at least one); default ["ingest"]. ingest covers consent:read and identity:write (not consent:write); read covers consent:read and profiles:lookup. events:correct (replace a stored event in place) is never implied by ingest, full covers it. write:catalog (change item availability and report engagement counts: POST /v1/catalogs/availability, PUT /v1/catalogs/signals) is never implied by ingest or read, full covers it. erase (delete a person\'s events and profile) is never implied by another scope, full included: add it only for a key that handles deletion requests.',
      },
      eraseLimitPerHour: {
        type: "integer",
        minimum: 1,
        maximum: 100000,
        description:
          "Erasures the key may ask for per clock hour (with the erase scope); default 60.",
      },
    },
    ["propertyId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/keys",
      post({
        orgId: orgOf(a, c),
        propertyId: str(a, "propertyId"),
        scopes: Array.isArray(a.scopes) && a.scopes.length ? a.scopes : ["ingest"],
        ...(a.expiresInDays ? { expiresInDays: a.expiresInDays } : {}),
        ...(a.eraseLimitPerHour ? { eraseLimitPerHour: a.eraseLimitPerHour } : {}),
      }),
    ),
};
