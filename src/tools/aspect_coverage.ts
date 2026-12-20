import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "aspect_coverage",
  op: "GET /aspects/coverage",
  access: "read",
  toolset: "events",
  description:
    "Which aspects this org actually holds (GET /aspects/coverage): per aspect the profiles that hold a live value, " +
    "by source (declared, observed, inferred), the median confidence, and the events dropped in the last 30 days " +
    "(consent, explicitConsent, type, disabled). Counted by the engine every 6 hours (computedAt; null with no items " +
    "means the first run has not happened). An aspect held by fewer than kMin (10) profiles, 50 when it is sensitive " +
    "or special, answers its counts as null with suppressed true; its drop counts are still given. Use held to see " +
    "only aspects some profile holds or some event was dropped for, then aspect_usage to find the field behind a " +
    "drop. get_aspect carries the same numbers as coverage.",
  inputSchema: obj({
    orgId: S.org,
    domain: {
      type: "string",
      description: "Comma-separated domains to keep, such as demographics,account",
    },
    held: {
      type: "boolean",
      description: "Only aspects some profile holds or some event was dropped for",
    },
    minProfiles: {
      type: "integer",
      minimum: 0,
      description: "Only aspects shown with at least this many profiles",
    },
    sort: {
      type: "string",
      description:
        "Comma-separated, - for descending: aspect, domain, profiles, medianConfidence, dropped. Default -profiles",
    },
    limit: { type: "integer", minimum: 1 },
    cursor: S.str,
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/coverage?${orgQuery(orgOf(a, c), {
        domain: opt(a, "domain"),
        held: a.held === undefined ? undefined : String(a.held),
        minProfiles: a.minProfiles === undefined ? undefined : String(a.minProfiles),
        sort: opt(a, "sort"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    ),
};
