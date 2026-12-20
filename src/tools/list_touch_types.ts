import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-53). */
export const tool: Tool = {
  name: "list_touch_types",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/attribution/touch-types",
  description:
    "The touch types the organisation declared for attribution (GET /analytics/attribution/touch-types): a partner, a referral or affiliate code, a creator link. Each reads the id of its touch from a URL parameter, an event attribute or a named event (a `touch` event feeds any type) and has its own lookback in days, credit weight, whether it is an exposure (credited only when a report names it) and whether the person's first touch is kept as the traits acquired.<name>.*. marketing (UTM, click-id and referrer touches) is built in and not listed.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/analytics/attribution/touch-types?${orgQuery(orgOf(a, c))}`),
};
