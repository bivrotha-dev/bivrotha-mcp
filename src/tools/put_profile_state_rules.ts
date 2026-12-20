import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const days = { type: "integer", minimum: 1, maximum: 366 };
const events = { type: "array", maxItems: 50, items: { type: "string" } };

/** Group: profiles. */
export const tool: Tool = {
  name: "put_profile_state_rules",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/state-rules",
  idempotent: true,
  preview: (a) =>
    `set the intent and lifecycle rules of ${a.property ? `property ${String(a.property)}` : "the org"}; fields left out return to their defaults`,
  description:
    "Set the rules behind a profile's intent and lifecycle (PUT /profiles/state-rules). " +
    "Replaces what was stored for the scope (the org, or `property`): every field is optional " +
    "and one left out takes the default, so send `{}` to restore the defaults. A property's " +
    "rules replace the org's wholesale. lifecycle: lapsingAfterDays, newMaxSessions, " +
    "engagedMinSessions, engagedWithinDays (not above lapsingAfterDays), sessionEvents and " +
    "activityEvents (null = the org's own sessions / any event). intent: windowDays, " +
    "purchaseReadyEvents, compareEvents, researchEvents, viewEvents, researchMinViews. Audiences " +
    "and stored features follow the org's rules within a minute.",
  inputSchema: obj({
    orgId: S.org,
    property: S.property,
    lifecycle: {
      type: "object",
      additionalProperties: false,
      properties: {
        lapsingAfterDays: days,
        newMaxSessions: { type: "integer", minimum: 0, maximum: 1000 },
        engagedMinSessions: { type: "integer", minimum: 1, maximum: 100000 },
        engagedWithinDays: days,
        sessionEvents: { ...events, type: ["array", "null"] },
        activityEvents: { ...events, type: ["array", "null"] },
      },
    },
    intent: {
      type: "object",
      additionalProperties: false,
      properties: {
        windowDays: days,
        purchaseReadyEvents: events,
        compareEvents: events,
        researchEvents: events,
        viewEvents: events,
        researchMinViews: { type: "integer", minimum: 1, maximum: 1000 },
      },
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/state-rules?${orgQuery(orgOf(a, c))}`,
      put({
        ...(a.property ? { property: a.property } : {}),
        ...(a.lifecycle ? { lifecycle: a.lifecycle } : {}),
        ...(a.intent ? { intent: a.intent } : {}),
      }),
    ),
};
