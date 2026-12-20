import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: debugging (DX-75). */
export const tool: Tool = {
  name: "data_health",
  access: "read",
  toolset: "debug",
  op: "GET /data-health",
  description:
    "The Data health page as JSON (GET /data-health): volume, quarantine, consent-drop, " +
    "destination delivery failure and schema violation rates over 30 days, each with a level " +
    "(ok, warn, bad) and a dashboard url, worst first, plus consent drops per reason and the SDK " +
    "versions of the last day, and `profileLimits`: how many people are at a profile limit " +
    "(traits, interests), per limit, with the newest. propertyId limits every signal to one property.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) =>
    mgmt(c, `/data-health?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
