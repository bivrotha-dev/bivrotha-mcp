import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const PII_ACTION = { type: "string", enum: ["off", "flag", "redact", "block"] };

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
    "{sampleRate 0..1, dailyBudget, schemaMode, piiMode}). The PII guard: piiKinds overrides piiMode per kind (email, phone, card, secret, ip), " +
    "piiRules adds your own patterns {name, pattern (RE2: no lookaround or backreferences), action} (max 20, reported as pii:<name>), " +
    "piiAllow lists field paths the guard skips (attributes.support_email, attributes.items[].contact; * is one segment), " +
    "urlStripParams are the parameters removed from page URLs and referrers (null = the default list, [] = none) and " +
    "piiSubjectIds (warn|block) is what an email-shaped subject id does. Fields left out go back to their defaults. " +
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
      piiKinds: obj({
        email: PII_ACTION,
        phone: PII_ACTION,
        card: PII_ACTION,
        secret: PII_ACTION,
        ip: PII_ACTION,
      }),
      piiRules: {
        type: "array",
        maxItems: 20,
        items: obj(
          {
            name: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
            pattern: { type: "string", maxLength: 256 },
            action: PII_ACTION,
          },
          ["name", "pattern", "action"],
        ),
      },
      piiAllow: { type: "array", maxItems: 200, items: { type: "string" } },
      urlStripParams: {
        type: ["array", "null"],
        maxItems: 50,
        items: { type: "string" },
      },
      piiSubjectIds: { type: "string", enum: ["warn", "block"] },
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
