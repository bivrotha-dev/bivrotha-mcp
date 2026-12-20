import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (MK-35). */
export const tool: Tool = {
  name: "search_gaps",
  access: "read",
  toolset: "analytics",
  op: "GET /analytics/search-gaps",
  description:
    "Unmet demand (GET /analytics/search-gaps): the searches that found at most `threshold` results (default 0), grouped by category, brand and size (`by`, comma-separated, default category), most gap searches first. Each row has searches, gapSearches, gapShare, previousGapSearches and changePct against the period just before, and the category's top taxonomy node; it is returned only when at least `k` (5-1000, default 10) distinct people made its gap searches, the rest are counted in `suppressed`. includeQueries lists the raw query texts at least k people typed (off by default; never for an org that marked query sensitive for analytics). Default range the last 30 days, at most 92. A search that sent no result count is never a gap: send `results` on every search.",
  inputSchema: obj({
    orgId: S.org,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    threshold: { type: "integer", minimum: 0, maximum: 1000 },
    by: {
      type: "string",
      description: "category, brand and size, comma-separated (default category)",
    },
    k: { type: "integer", minimum: 5, maximum: 1000 },
    limit: { type: "integer", minimum: 1, maximum: 200 },
    includeQueries: { type: "boolean" },
    propertyId: S.str,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/analytics/search-gaps?${orgQuery(orgOf(a, c), {
        from: opt(a, "from"),
        to: opt(a, "to"),
        threshold: a.threshold === undefined ? undefined : String(a.threshold),
        by: opt(a, "by"),
        k: a.k === undefined ? undefined : String(a.k),
        limit: a.limit === undefined ? undefined : String(a.limit),
        includeQueries: a.includeQueries === undefined ? undefined : String(a.includeQueries),
        propertyId: opt(a, "propertyId"),
      })}`,
    ),
};
