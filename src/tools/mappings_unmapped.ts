import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "mappings_unmapped",
  access: "read",
  toolset: "events",
  op: "GET /mappings/unmapped",
  description:
    "The values of a mapped field that nothing mapped yet (GET /mappings/unmapped), most frequent " +
    "first: value, events (live events that carried it), items (catalog items it placed nothing " +
    "for), firstSeenAt, lastSeenAt and up to three suggestions {node, label, score} from the words " +
    "of the value against the public taxonomy. With eventName the field is an event attribute; " +
    "without it, a catalog item field (category or brand). Pick a node per value and send them with " +
    "mapping_values_put; a mapped value leaves the report. Values that look like personal data are " +
    "never listed. Page with cursor, or all: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: S.str,
      field: S.str,
      sort: { type: "string", enum: ["-events", "-items", "-lastSeenAt"] },
      search: S.str,
      cursor: S.str,
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      all: S.all,
    },
    ["field"],
  ),
  run: (a, c) =>
    listPages(
      c,
      "/mappings/unmapped",
      orgQuery(orgOf(a, c), {
        field: opt(a, "field"),
        eventName: opt(a, "eventName"),
        sort: opt(a, "sort"),
        search: opt(a, "search"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
