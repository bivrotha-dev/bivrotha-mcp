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
    "Replace a property's event policy: schemaMode, piiMode, sessionTimeoutSeconds (60..86400, default 1800: inactivity that ends a session), lateEvents ({lateAfterSeconds 60..86400, action mark|profile_only, journeysMaxAgeSeconds 60..34128000: the age past which an event starts no journey, destinationsMaxAgeSeconds 60..34128000: the age past which an event is not sent to ads, CRM, chat or automation destinations; null = no limit}), unknownEvents and unregisteredFields " +
    "(allow, warn, quarantine or reject; null follows schemaMode) and rules (event name or * -> " +
    "{sampleRate 0..1, dailyBudget, schemaMode, piiMode}). Events over budget or sampled out are dropped, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
      piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
      sessionTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
      lateEvents: obj({
        lateAfterSeconds: { type: "integer", minimum: 60, maximum: 86400 },
        action: { type: "string", enum: ["mark", "profile_only"] },
        journeysMaxAgeSeconds: { type: ["integer", "null"], minimum: 60, maximum: 34128000 },
        destinationsMaxAgeSeconds: { type: ["integer", "null"], minimum: 60, maximum: 34128000 },
      }),
      unknownEvents: { enum: ["allow", "warn", "quarantine", "reject", null] },
      unregisteredFields: { enum: ["allow", "warn", "quarantine", "reject", null] },
      rules: {
        type: "object",
        additionalProperties: obj({
          sampleRate: { type: "number", minimum: 0, maximum: 1 },
          dailyBudget: { type: "integer", minimum: 1 },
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
