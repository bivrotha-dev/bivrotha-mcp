import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "save_flag",
  access: "write",
  description:
    "Create or update a flag or experiment on a property. Changes to a prod property are refused unless confirm: true (sent as x-confirm-environment: prod).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
      enabled: { type: "boolean" },
      default_variant: S.str,
      variants: {
        type: "array",
        items: obj({ key: S.str, weight: { type: "integer", minimum: 0 } }, ["key", "weight"]),
      },
      audience: { type: ["string", "null"] },
      rollout_pct: { type: "number", minimum: 0, maximum: 100 },
      confirm: S.confirm,
    },
    ["propertyId", "key", "enabled", "default_variant", "variants", "rollout_pct"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm, ...body } = a;
    return mgmt(
      c,
      `/flags?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      put({ audience: null, ...body }),
      confirm === true ? { "x-confirm-environment": "prod" } : {},
    );
  },
};
