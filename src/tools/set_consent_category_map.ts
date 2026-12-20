import { mgmt, obj, orgOf, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent and signing keys (docs/consent/verified-receipts.md). */
export const tool: Tool = {
  name: "set_consent_category_map",
  access: "sensitive",
  toolset: "people",
  op: "PUT /consent/settings",
  idempotent: true,
  preview: (a) =>
    `Replace the consent category map of property ${String(a.propertyId)}: webhooks from its consent platform then read its categories as mapped.`,
  description:
    'Replace a property\'s consent category map: a consent platform\'s own category names (lower-cased) to the purposes or consent scopes they stand for, e.g. {"statistics": ["analytics"], "marketing": ["advertising"]}. [] marks a category strictly necessary (ignored). functional is a category name here, never a purpose. security is refused (422 not_consent_based). {} removes the map. Needs confirm: true and may require approval.',
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      categoryMap: {
        type: "object",
        additionalProperties: { type: "array", items: { type: "string" } },
      },
      confirm: S.confirm,
    },
    ["propertyId", "categoryMap"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/consent/settings",
      put({ orgId: orgOf(a, c), propertyId: str(a, "propertyId"), categoryMap: a.categoryMap }),
    ),
};
