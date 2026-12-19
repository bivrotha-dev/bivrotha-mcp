import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "list_interest_aliases",
  access: "read",
  toolset: "people",
  op: "GET /interests/aliases",
  description:
    'Interest aliases of the org (GET /interests/aliases): spellings of one value ("Nike SB", ' +
    '"NIKE inc.") folded onto one canonical value per kind, grouped as {kind, to, from[]}. ' +
    "kind is brand, category, size or an item attribute name; search matches the canonical value " +
    "or a spelling; page with cursor (or all: true for every page).",
  inputSchema: obj({
    orgId: S.org,
    kind: S.str,
    search: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/interests/aliases",
      orgQuery(orgOf(a, c), {
        kind: opt(a, "kind"),
        search: opt(a, "search"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
