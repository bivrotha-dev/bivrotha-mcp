import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "search_aspects",
  access: "read",
  toolset: "events",
  op: "GET /aspects/search",
  description:
    "Find standard aspects (what a profile can say about a person) for a word, a phrase or a whole " +
    "sentence, e.g. 'how often someone sells used clothes' (GET /aspects/search). Ranked: every item " +
    "is an aspect with score (0 to 1) and reason {fields, terms, text} saying where and why it " +
    "matched (key, label, alias, synonym, value, description). Matches synonyms and enum values, " +
    "which list_aspects search (a plain substring filter) does not. limit 1 to 50 (default 10); " +
    "domain is a comma list. Use get_aspect for one aspect's relations; list_aspects to filter by " +
    "type, sources or purposes.",
  inputSchema: obj(
    {
      orgId: S.org,
      q: { type: "string", minLength: 1, maxLength: 300 },
      limit: { type: "integer", minimum: 1, maximum: 50 },
      domain: S.str,
      sensitivity: S.str,
    },
    ["q"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/search?${orgQuery(orgOf(a, c), {
        q: str(a, "q"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        domain: opt(a, "domain"),
        sensitivity: opt(a, "sensitivity"),
      })}`,
    ),
};
