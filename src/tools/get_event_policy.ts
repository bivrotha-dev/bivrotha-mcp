import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "get_event_policy",
  access: "read",
  description:
    "A property's event policy (EV-3, EV-5, EV-13): schemaMode, piiMode, sessionTimeoutSeconds (how long inactivity ends a session) and per-event rules (sampleRate, dailyBudget).",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
};
