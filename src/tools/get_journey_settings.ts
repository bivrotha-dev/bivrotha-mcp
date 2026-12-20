import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (AJ-56): the org-wide holdout. */
export const tool: Tool = {
  name: "get_journey_settings",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/settings",
  description:
    "The org's journey settings (GET /journeys/settings): the frequency cap per person across every " +
    "journey, quiet hours, channel defaults, test subjects, and the org-wide holdout: globalHoldout " +
    "{pct, categories, since} (pct percent of the people get no send from any journey; null = none) " +
    "and holdoutExempt (subjects no holdout applies to).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/journeys/settings?${orgQuery(orgOf(a, c))}`),
};
