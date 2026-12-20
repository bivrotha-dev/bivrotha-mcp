import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "get_event_policy",
  access: "read",
  toolset: "events",
  op: "GET /events/policy",
  description:
    "A property's event policy (EV-3, EV-5, EV-13): schemaMode, piiMode, sessionTimeoutSeconds (how long inactivity ends a session), clockSkew (whether sentAt corrects occurredAt and the largest difference corrected, EV-28) lateEvents (when an event is late and the ages past which it is kept out of journeys and time-sensitive destinations) and per-event rules (sampleRate, sampleBy event|subject|session, dailyBudget, onOverBudget drop|quarantine|sample, overBudgetSampleRate), neverSample (the events no sampling rule applies to; null = the default list, shown in effectiveNeverSample), " +
    "the PII guard (piiKinds, piiRules, piiAllow, urlStripParams, piiSubjectIds), " +
    "usage (today's use of every daily budget by event name: used, budget, held, resetsAt), " +
    "its `version` (1 for the first save, +1 on every change; 0 = never saved) and `updatedAt`. " +
    "Events carry the version the edge judged them by as policyVersion (EV-69).",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`),
};
