import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "save_flag",
  access: "write",
  preview: (a) =>
    `Save flag ${String(a.key)} on property ${String(a.propertyId)} (a prod property changes live traffic).`,
  description:
    "Create or update a flag or experiment on a property. Changes to a prod property are refused unless the user confirmed (send confirm: true with the confirmationToken from the first answer; sent as x-confirm-environment: prod).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
      enabled: { type: "boolean" },
      defaultVariant: S.str,
      variants: {
        type: "array",
        items: obj({ key: S.str, weight: { type: "integer", minimum: 0 } }, ["key", "weight"]),
      },
      audience: { type: ["string", "null"] },
      rolloutPct: { type: "number", minimum: 0, maximum: 100 },
      prerequisites: {
        type: "array",
        maxItems: 5,
        description:
          "Flags of the property that must serve the variant to the same person first, else this flag serves its default (no cycles).",
        items: obj({ flag: S.str, variant: S.str }, ["flag", "variant"]),
      },
      exclusionGroup: {
        type: ["string", "null"],
        description:
          "Exclusion group: flags of one group split the population so nobody is in two of them. Needs exclusionShare.",
      },
      exclusionShare: {
        type: ["number", "null"],
        exclusiveMinimum: 0,
        maximum: 100,
        description:
          "Percent of the exclusion group this flag owns; the server allocates the range.",
      },
      confirm: S.confirm,
    },
    ["propertyId", "key", "enabled", "defaultVariant", "variants", "rolloutPct"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm, ...body } = a;
    return mgmt(
      c,
      `/flags/${encodeURIComponent(str(a, "key"))}?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      put({ audience: null, ...body }),
      confirm === true ? { "x-confirm-environment": "prod" } : {},
    );
  },
};
