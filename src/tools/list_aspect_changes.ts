import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspect_changes",
  access: "read",
  toolset: "events",
  op: "GET /aspects/changes",
  description:
    "What each release of the standard aspect map changed (GET /aspects/changes): added, removed, " +
    "merged (the key is now an alias of mergedInto), retyped, reclassified (sensitivity, category, " +
    "pii, explicit consent), purposes_changed, half_life_changed, values_changed, relabeled. Each row " +
    "has before and after (only the facets that differ) and affectsOrg (the org has an override on " +
    "the key or has stored it). since is the release you last saw (default 0); change is a comma " +
    "list of kinds; affected: true keeps what touches this org. The answer names the latest " +
    "release in version. A since past it is a 422 since_in_future. Page with cursor, or all: true.",
  inputSchema: obj({
    orgId: S.org,
    since: { type: "integer", minimum: 0 },
    change: S.str,
    affected: { type: "boolean" },
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/aspects/changes",
      orgQuery(orgOf(a, c), {
        since: a.since === undefined ? undefined : String(a.since),
        change: opt(a, "change"),
        affected: a.affected === true ? "true" : undefined,
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
