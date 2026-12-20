import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags. */
export const tool: Tool = {
  name: "copy_flag",
  access: "write",
  toolset: "analytics",
  op: "POST /flags/{key}/copy",
  preview: (a) =>
    `Copy flag ${String(a.key)} from property ${String(a.propertyId)} to property ${String(a.toPropertyId)} (a prod target changes live traffic).`,
  description:
    "Copy a flag to another property of the same org (POST /flags/{key}/copy). The copy keeps the targeting, variants, rules, guardrails and rollout plan, and starts switched off unless enabled is true; it does not carry the kill, the guardrail readout, the rollout step or the schedule window. An existing flag of that key in the target is refused (409 flag_exists) unless overwrite is true. Every audience the flag names must exist in the org (422 unknown_audience). Writing to a prod target is refused unless the user confirmed (send the confirmationToken from the first answer; sent as x-confirm-environment: prod).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
      toPropertyId: S.property,
      enabled: { type: "boolean", description: "Switch the copy on (default false)" },
      overwrite: { type: "boolean", description: "Replace a flag of that key in the target" },
      confirm: S.confirm,
    },
    ["propertyId", "key", "toPropertyId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/flags/${enc(str(a, "key"))}/copy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      post({
        toPropertyId: str(a, "toPropertyId"),
        enabled: a.enabled === true,
        overwrite: a.overwrite === true,
      }),
      a.confirm === true ? { "x-confirm-environment": "prod" } : {},
    ),
};
