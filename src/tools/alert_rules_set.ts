import { json, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert rules). */
export const tool: Tool = {
  name: "alert_rules_set",
  access: "write",
  toolset: "config",
  op: "PUT /observability/rules",
  description:
    "Change alert rules of the org or of one property (PUT /observability/rules). Each rule names a kind and any of " +
    "enabled, threshold, windowMinutes (5 to 1440, volume and quarantine kinds), severity, mutedUntil (ISO time, no alert " +
    "of the kind before it) and renotifyMinutes (15 to 10080: send a still-firing alert again); a field left out stays and " +
    "null resets it to the default. Privacy alerts (sensitive_detected, small_cohort_extraction, key_exposure) can be " +
    "muted but not switched off. Lowering a threshold makes small properties alert more: check with alert_rules_get " +
    "what the default is. renotifyMinutes at the top level sets the org's default re-notify interval (not with propertyId).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: {
        ...S.property,
        description: "Change this property's rules instead of the org's",
      },
      rules: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            kind: { type: "string", description: "An alert kind, e.g. volume_zero" },
            enabled: { type: "boolean" },
            threshold: { type: ["number", "null"], minimum: 0 },
            windowMinutes: { type: ["integer", "null"], minimum: 5, maximum: 1440 },
            severity: { enum: ["info", "warning", "critical", null] },
            mutedUntil: { type: ["string", "null"], format: "date-time" },
            renotifyMinutes: { type: ["integer", "null"], minimum: 15, maximum: 10080 },
          },
          required: ["kind"],
        },
      },
      renotifyMinutes: { type: ["integer", "null"], minimum: 15, maximum: 10080 },
    },
    ["rules"],
  ),
  run: (a, c) =>
    mgmt(c, `/observability/rules?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`, {
      method: "PUT",
      ...json({
        rules: a.rules,
        ...(a.renotifyMinutes !== undefined ? { renotifyMinutes: a.renotifyMinutes } : {}),
      }),
    }),
};
