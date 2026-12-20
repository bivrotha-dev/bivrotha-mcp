import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_aspect_types",
  access: "read",
  toolset: "events",
  op: "GET /aspects/types",
  description:
    "The closed list of aspect value types (GET /aspects/types): string, integer, number, boolean, " +
    "date, datetime, enum, multi_enum, money, ratio, score, range, array, map, object, id, " +
    "entity_list, size ({system, value, scale?, width?, length?}; get_size_conversions has the " +
    "conversion table). Each has what it means on the wire, its JSON Schema and an example. A ratio is " +
    "always 0..1 and a score always 0..100; any other scale is a number with a range and a unit. " +
    "get_aspect returns the schema of one aspect, which narrows its type's schema.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/aspects/types?${orgQuery(orgOf(a, c), {})}`),
};
