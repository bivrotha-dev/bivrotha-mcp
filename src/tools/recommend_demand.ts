import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations (docs/recommendations.md, "Demand: what to stock or list", RC-112). */
export const tool: Tool = {
  name: "recommend_demand",
  access: "read",
  toolset: "catalog",
  op: "GET /recommend/demand",
  description:
    "What consented people are interested in against what a catalog has for sale, per taxonomy node, brand and size: `interested` (consented subjects, never under 50), `views30d`, `liveItems` (available and in stock), `interestedPerItem` and a `level` (unmet: no live item; scarce: above the catalog's 90th percentile; served). Highest interest per live item first: the first rows are what to stock or tell sellers to list. A daily aggregate; before the first run `rows` is empty and `computedAt` null. `dimension` limits the answer to taxonomy, brand or size; page with `cursor`.",
  inputSchema: obj({
    orgId: S.org,
    catalog: { ...S.str, description: "Default `default`" },
    dimension: { type: "string", enum: ["taxonomy", "brand", "size"] },
    minInterested: { type: "integer", minimum: 50 },
    limit: { type: "integer", minimum: 1, maximum: 200 },
    cursor: { ...S.str, description: "The nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/recommend/demand?${orgQuery(orgOf(a, c), {
        catalog: String(a.catalog ?? "default"),
        dimension: opt(a, "dimension"),
        minInterested: a.minInterested === undefined ? undefined : String(a.minInterested),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
