import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const OUTCOMES = [
  "accepted",
  "coerced",
  "consent_dropped",
  "explicit_consent_dropped",
  "type_rejected",
  "disabled",
  "ignored_mode",
  "ignored_schema_field",
  "matched_history",
];

/** Group: orientation. */
export const tool: Tool = {
  name: "aspect_usage",
  access: "read",
  toolset: "events",
  op: "GET /aspects/usage",
  description:
    "Which fields of this org's events were read as which aspects (GET /aspects/usage): per field its path, the " +
    "aspect key, how it was recognised (via: key, alias, domain_object or annotation), the event, and how many events " +
    "ended each way (accepted, coerced, consent_dropped, explicit_consent_dropped, type_rejected, disabled, " +
    "ignored_mode, ignored_schema_field, matched_history). Use it to find an unrelated field that an aspect " +
    "swallowed, then set the event's mode to explicit or off with put_schema_settings (aspects) or the property's " +
    "with set_event_policy (aspectsMode), or switch the aspect off with override_aspect.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    event: S.str,
    key: { type: "string", description: "Only fields mapped to this aspect key" },
    outcome: { type: "string", enum: OUTCOMES },
    days: { type: "integer", minimum: 1, maximum: 90, description: "Window in days, default 30" },
    limit: { type: "integer", minimum: 1, maximum: 200 },
    cursor: S.str,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/usage?${orgQuery(orgOf(a, c), {
        propertyId: opt(a, "propertyId"),
        event: opt(a, "event"),
        key: opt(a, "key"),
        outcome: opt(a, "outcome"),
        days: a.days === undefined ? undefined : String(a.days),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
