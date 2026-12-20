import { mgmt, obj, opt, orgOf, post, S, str, strs } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "create_source",
  access: "write",
  toolset: "events",
  op: "POST /sources",
  description:
    "Create a source. kind public (needs propertyId): one shipped client with a public key of its own (bvp_, safe to ship), optional allowedOrigins and appIds. kind server (default): a backend write key; its secret is returned once: store it in a secret manager, never in code or chat logs.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "Unique in the org, e.g. web, ios, android, extension" },
      kind: { enum: ["server", "public"] },
      propertyId: S.property,
      tags: strs,
      allowedOrigins: {
        ...strs,
        description:
          "Public only: domains (example.com, *.example.com) or whole origins (chrome-extension://<id>). Empty: the property's domains.",
      },
      appIds: {
        ...strs,
        description:
          "Public only: bundle ids, package names or extension ids accepted in X-Bivrotha-App.",
      },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/sources",
      post({
        orgId: orgOf(a, c),
        name: str(a, "name"),
        ...(opt(a, "kind") ? { kind: a.kind } : {}),
        ...(opt(a, "propertyId") ? { propertyId: a.propertyId } : {}),
        ...(Array.isArray(a.tags) ? { tags: a.tags } : {}),
        ...(Array.isArray(a.allowedOrigins) ? { allowedOrigins: a.allowedOrigins } : {}),
        ...(Array.isArray(a.appIds) ? { appIds: a.appIds } : {}),
      }),
    ),
};
