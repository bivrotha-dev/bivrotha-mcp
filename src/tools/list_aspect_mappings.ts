import { listPages, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspect_mappings",
  access: "read",
  toolset: "events",
  op: "GET /aspects/mappings",
  description:
    "The org's stored field-to-aspect mappings (GET /aspects/mappings): the engine reads the value " +
    "at sourcePath of an event named `event` (or any event, `*`) as `aspect`, through valueMap and " +
    "unit. event and aspect narrow the list. Page with cursor, or all: true. Change them with " +
    "map_aspect and unmap_aspect.",
  inputSchema: obj({
    orgId: S.org,
    event: S.str,
    aspect: S.str,
    cursor: S.str,
    limit: { type: "integer" },
    all: S.all,
  }),
  run: (a, c) =>
    listPages(
      c,
      "/aspects/mappings",
      orgQuery(orgOf(a, c), {
        event: opt(a, "event"),
        aspect: opt(a, "aspect"),
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    ),
};
