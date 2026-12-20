import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-57). */
export const tool: Tool = {
  name: "list_campaign_links",
  access: "read",
  toolset: "analytics",
  op: "GET /links",
  description:
    "The campaign links of the organisation, newest first (GET /links): each has its ref, the `url` to share (when it has a destination), the touch type and id it records, campaign, meta, expiry and archive time. Filter by touchType or touchId; archived=true also lists archived links. Paged: when nextCursor is set send it back as `cursor`. Conversions per link: query_analytics kind=attribution with groupBy=link.",
  inputSchema: obj({
    orgId: S.org,
    touchType: S.str,
    touchId: S.str,
    archived: { type: "boolean" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    cursor: S.str,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/links?${orgQuery(orgOf(a, c), {
        touchType: opt(a, "touchType"),
        touchId: opt(a, "touchId"),
        archived: a.archived === true ? "true" : undefined,
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
