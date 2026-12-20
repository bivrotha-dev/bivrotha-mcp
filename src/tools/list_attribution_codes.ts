import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-59). */
export const tool: Tool = {
  name: "list_attribution_codes",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/attribution/codes",
  description:
    "The coupon and promotion codes mapped to touches (GET /analytics/attribution/codes), by code: each with the touch type and id it records, campaign and expiry. Give `code` to read one (case ignored); touchType and touchId filter. Paged: send nextCursor back as `cursor`.",
  inputSchema: obj({
    orgId: S.org,
    code: S.str,
    touchType: S.str,
    touchId: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: S.str,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/analytics/attribution/codes?${orgQuery(orgOf(a, c), {
        code: opt(a, "code"),
        touchType: opt(a, "touchType"),
        touchId: opt(a, "touchId"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
