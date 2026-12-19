import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "set_event_policy",
  access: "sensitive",
  preview: (a) =>
    `Replace the event policy of property ${String(a.propertyId)}: schemaMode=${String(a.schemaMode ?? "warn")}, ` +
    `piiMode=${String(a.piiMode ?? "flag")}, ${Object.keys((a.rules as object) ?? {}).length} rule(s). The edge applies it within ~30 seconds.`,
  description:
    "Replace a property's event policy: schemaMode, piiMode, sessionTimeoutSeconds (60..86400, default 1800: inactivity that ends a session), unknownEvents and unregisteredFields " +
    "(allow, warn, quarantine or reject; null follows schemaMode) and rules (event name or * -> " +
    "{sampleRate 0..1, sampleBy event|subject|session (subject keeps a person's events together so funnels stay whole), dailyBudget, onOverBudget drop|quarantine|sample (quarantine holds up to 5x the budget for release_quarantined_events), overBudgetSampleRate 0..1, schemaMode, piiMode}) " +
    "and neverSample (event names no sampling rule applies to, max 200; null = identify, traits, group and every event with a revenue field; a rule that samples a listed event is refused with never_sample_conflict). " +
    "Events over budget or sampled out are dropped, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
      piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
      sessionTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
      unknownEvents: { enum: ["allow", "warn", "quarantine", "reject", null] },
      unregisteredFields: { enum: ["allow", "warn", "quarantine", "reject", null] },
      neverSample: { type: ["array", "null"], items: { type: "string" }, maxItems: 200 },
      rules: {
        type: "object",
        additionalProperties: obj({
          sampleRate: { type: "number", minimum: 0, maximum: 1 },
          sampleBy: { type: "string", enum: ["event", "subject", "session"] },
          dailyBudget: { type: "integer", minimum: 1 },
          onOverBudget: { type: "string", enum: ["drop", "quarantine", "sample"] },
          overBudgetSampleRate: { type: "number", minimum: 0, maximum: 1 },
          schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
          piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
        }),
      },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
    return mgmt(
      c,
      `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      put(body),
    );
  },
};
