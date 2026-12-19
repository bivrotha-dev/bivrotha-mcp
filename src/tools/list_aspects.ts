import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspects",
  access: "read",
  description:
    "Standard aspects (what a profile can say about a person, e.g. demographics.age_band) with this " +
    "org's overrides and the org's own aspects, named x.<name> (GET /aspects). search matches " +
    "key/label/description; domain and type (a value type, see list_aspect_types) are comma lists; " +
    "origin: standard or org keeps one side; page with cursor (or all: true for every page). " +
    "GET /aspects/domains lists the domains.",
  inputSchema: obj({
    orgId: S.org,
    search: S.str,
    domain: S.str,
    type: S.str,
    sensitivity: S.str,
    origin: { type: "string", enum: ["standard", "org"] },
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
        type: opt(a, "type"),
        sensitivity: opt(a, "sensitivity"),
        origin: opt(a, "origin"),
        sort: opt(a, "sort"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
