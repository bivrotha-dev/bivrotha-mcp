import { mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "create_key",
  access: "write",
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
          enum: ["full", "ingest", "read", "read:features", "read:recommend", "read:segments"],
        },
        description: 'Permission scopes (at least one); default ["ingest"].',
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
      }),
    ),
};
