import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const PII_ACTION = { type: "string", enum: ["off", "flag", "redact", "block"] };

/** Group: events. */
export const tool: Tool = {
  name: "set_event_policy",
  access: "sensitive",
  toolset: "events",
  op: "PUT /events/policy",
  idempotent: true,
  preview: (a) =>
    `Replace the event policy of property ${String(a.propertyId)}: schemaMode=${String(a.schemaMode ?? "warn")}, ` +
    `piiMode=${String(a.piiMode ?? "redact")}, aspectsMode=${String(a.aspectsMode ?? "auto")}, ${Object.keys((a.rules as object) ?? {}).length} rule(s). The edge applies it within ~30 seconds.`,
  description:
    "Replace a property's event policy: schemaMode, piiMode (off, flag, redact or block; default redact, which replaces email, phone, card, IP address, IBAN, national id, API key and token values, and address and name fields, with [redacted]), sessionTimeoutSeconds (60..86400, default 1800: inactivity that ends a session), clockSkew ({correct: boolean, maxSeconds: 60..2592000}: whether sentAt corrects occurredAt and the largest clock difference corrected, default on and 86400), lateEvents ({lateAfterSeconds 60..86400, action mark|profile_only, journeysMaxAgeSeconds 60..34128000: the age past which an event starts no journey, destinationsMaxAgeSeconds 60..34128000: the age past which an event is not sent to ads, CRM, chat or automation destinations; null = no limit}), unknownEvents and unregisteredFields " +
    "(allow, warn, quarantine or reject; null follows schemaMode), oversize (reject, the default, refuses an event with a string over 4096 characters; truncate cuts it and warns), sensitiveItems (keep, the default: a sensitive word only in a title, name, category or description of an item stores and counts the event, builds no interest and keeps it inside the org; quarantine holds it back) with sensitiveAllow (words of the sensitive-term list accepted in those fields, max 200), and rules (event name or * -> " +
    "{sampleRate 0..1, sampleBy event|subject|session (subject keeps a person's events together so funnels stay whole), dailyBudget, onOverBudget drop|quarantine|sample (quarantine holds up to 5x the budget for release_quarantined_events), overBudgetSampleRate 0..1, schemaMode, piiMode}). neverSample (event names no sampling rule applies to, max 200; null = identify, traits, group and every event with a revenue field; a rule that samples a listed event is refused with never_sample_conflict). The PII guard: piiKinds overrides piiMode per kind (email, phone, card, secret, ip), " +
    "piiRules adds your own patterns {name, pattern (RE2: no lookaround or backreferences), action} (max 20, reported as pii:<name>), " +
    "piiAllow lists field paths the guard skips (attributes.support_email, attributes.items[].contact; * is one segment), " +
    "urlStripParams are the parameters removed from page URLs and referrers (null = the default list, [] = none) and " +
    "piiSubjectIds (warn|block) is what an email-shaped subject id does. aspectsMode (auto, the default; explicit; off) is how the " +
    "property's fields are read as aspects: auto reads full aspect keys, retired names and objects named after an aspect domain, explicit " +
    "reads only full keys and schema fields annotated x-aspect, off reads nothing (an event's own aspects setting in put_schema_settings wins). " +
    "refundedPurchases (count, the default, or exclude) is what a fully refunded or cancelled purchase counts for: exclude leaves it out of experiments, funnels, attribution, lookalike seeds, prediction labels and recommendation signals (revenue and lifetime value are net either way); revenueRefundsBy (purchase, the default, or refund) is the period the revenue report puts a refund in; revenueRules ({giftCards: deferred (the default: the sale of a gift card is not revenue, what is spent on purchases is) or at_sale (the sale is revenue, the spend is not)}; read from stored events, so a change moves past totals). Fields left out go back to their defaults. " +
    "lanes (max 50, one per source) keep the events of a named server source for analytics, measurement and security without a consent receipt, on the basis the controller declares: " +
    "[{source, basis contract|legitimate_interest, purposes (analytics, measurement, security only), events (1..50 exact names), subjects external|any, scope property|group, retentionDays 1..395 (default 180), fields (attribute names the lane keeps)}]; " +
    "never personalization, recommendations, advertising or sharing. securityLane (default false) adds security to every event of the property so a visitor with no answer is kept for fraud checks. Both change what is collected without consent and need the consent permission; read docs/consent/lawful-basis.md first. Omitting them removes them. " +
    "externalSubjects ({crossScopeMerge: boolean, default false}) lets the verified email or phone of an external subject (a person known only by an id of another system) merge its profiles across scopes, so the same buyer at two stores becomes one profile; it needs the consent permission and omitting it turns it off. " +
    "Events over budget or sampled out are dropped, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
      piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
      sessionTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
      clockSkew: obj({
        correct: { type: "boolean" },
        maxSeconds: { type: "integer", minimum: 60, maximum: 2592000 },
      }),
      lateEvents: obj({
        lateAfterSeconds: { type: "integer", minimum: 60, maximum: 86400 },
        action: { type: "string", enum: ["mark", "profile_only"] },
        journeysMaxAgeSeconds: { type: ["integer", "null"], minimum: 60, maximum: 34128000 },
        destinationsMaxAgeSeconds: { type: ["integer", "null"], minimum: 60, maximum: 34128000 },
      }),
      unknownEvents: { enum: ["allow", "warn", "quarantine", "reject", null] },
      unregisteredFields: { enum: ["allow", "warn", "quarantine", "reject", null] },
      oversize: { type: "string", enum: ["reject", "truncate"] },
      sensitiveItems: { type: "string", enum: ["keep", "quarantine"] },
      sensitiveAllow: { type: "array", maxItems: 200, items: { type: "string", maxLength: 64 } },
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
      aspectsMode: { type: "string", enum: ["auto", "explicit", "off"] },
      refundedPurchases: { type: "string", enum: ["count", "exclude"] },
      revenueRefundsBy: { type: "string", enum: ["purchase", "refund"] },
      returnEffects: {
        type: "object",
        description:
          "What a returned purchase undoes, by reason (did_not_fit, not_as_described, damaged, wrong_item, not_authentic, changed_mind, late, other): {purchased: remove|keep, interest: 0..1, size: keep|remove|negative, boughtTogether: remove|keep}. {} (default) uses the built-in table.",
        additionalProperties: {
          type: "object",
          properties: {
            purchased: { type: "string", enum: ["remove", "keep"] },
            interest: { type: "number", minimum: 0, maximum: 1 },
            size: { type: "string", enum: ["keep", "remove", "negative"] },
            boughtTogether: { type: "string", enum: ["remove", "keep"] },
          },
        },
      },
      revenueRules: obj({ giftCards: { type: "string", enum: ["deferred", "at_sale"] } }),
      neverSample: { type: ["array", "null"], items: { type: "string" }, maxItems: 200 },
      lanes: {
        type: "array",
        maxItems: 50,
        items: obj(
          {
            source: { type: "string", minLength: 1, maxLength: 64 },
            basis: { type: "string", enum: ["contract", "legitimate_interest"] },
            purposes: {
              type: "array",
              minItems: 1,
              items: { type: "string", enum: ["analytics", "measurement", "security"] },
            },
            events: { type: "array", minItems: 1, maxItems: 50, items: { type: "string" } },
            subjects: { type: "string", enum: ["external", "any"] },
            scope: { type: "string", enum: ["property", "group"] },
            retentionDays: { type: "integer", minimum: 1, maximum: 395 },
            fields: { type: "array", maxItems: 100, items: { type: "string" } },
          },
          ["source", "basis", "purposes", "events"],
        ),
      },
      securityLane: { type: "boolean" },
      externalSubjects: obj({ crossScopeMerge: { type: "boolean" } }),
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
