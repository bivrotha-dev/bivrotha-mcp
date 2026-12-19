import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspects",
  access: "read",
  toolset: "events",
  op: "GET /aspects",
  description:
    "Standard aspects (what a profile can say about a person, e.g. demographics.age_band) with this " +
    "org's overrides (GET /aspects). search matches key/label/description; domain is a comma list; " +
    "page with cursor (or all: true for every page). GET /aspects/domains lists the domains.",
  inputSchema: obj({
    orgId: S.org,
    search: S.str,
    domain: S.str,
    sensitivity: S.str,
    sort: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/aspects",
      orgQuery(orgOf(a, c), {
        search: opt(a, "search"),
        domain: opt(a, "domain"),
        sensitivity: opt(a, "sensitivity"),
        sort: opt(a, "sort"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
