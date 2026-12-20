import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const SECTIONS = ["flags", "sdkConfig", "eventPolicy", "consent", "network"];

/** Group: properties (OP-16). */
export const tool: Tool = {
  name: "promote_property",
  access: "write",
  toolset: "config",
  op: "POST /properties/{id}/promote",
  description:
    "Set the settings of one property down on another property of the org (for example staging onto prod). dryRun defaults to TRUE and answers the plan: {changes, planDigest, kept}; changes is the list of {op, kind, name, fields} a real run would make, planDigest is 64 hex characters that a config approval (POST /config/approvals with summary = changes and planDigest) binds to. Send dryRun: false to write; pass planDigest of the plan you showed the user (409 promote_plan_changed when the target moved on), approval when the org requires a second approver for a sensitive kind (consent, networkControls), and confirmEnvironment: prod when the target is a production property. Creates and updates only; the target's own SDK config endpoint is kept; flag kills and rollout steps are not copied; experiments arrive as drafts. `only` limits the sections (flags, sdkConfig, eventPolicy, consent, network).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: { ...S.property, description: "The source property" },
      to: { type: "string", format: "uuid", description: "The target property" },
      only: { type: "array", items: { enum: SECTIONS }, minItems: 1, maxItems: 5 },
      dryRun: { type: "boolean", description: "Default true: answer the plan only" },
      planDigest: { type: "string", pattern: "^[0-9a-f]{64}$" },
      approval: { type: "string", format: "uuid" },
      confirmEnvironment: {
        type: "string",
        description: "Send prod when the target is a production property",
      },
    },
    ["propertyId", "to"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/promote?${orgQuery(orgOf(a, c))}`,
      post({
        to: str(a, "to"),
        dryRun: a.dryRun !== false,
        ...(Array.isArray(a.only) ? { only: a.only } : {}),
        ...(opt(a, "planDigest") ? { planDigest: str(a, "planDigest") } : {}),
      }),
      {
        ...(opt(a, "approval") ? { "x-config-approval": str(a, "approval") } : {}),
        ...(opt(a, "confirmEnvironment")
          ? { "x-confirm-environment": str(a, "confirmEnvironment") }
          : {}),
      },
    ),
};
