import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "mapping_coverage",
  access: "read",
  toolset: "events",
  op: "GET /mappings/coverage",
  description:
    "How much of each mapped event field reaches a taxonomy node (GET /mappings/coverage): per field " +
    "the rules, the mapped values, the unmapped values seen on live events with their counts, and " +
    "events / values with total, mapped and unmappedShare (the share of events and of distinct " +
    "values that reach no node). top lists the most frequent unmatched values over every field. " +
    "event and sourcePath narrow it to one field; limit is unmapped values per field (1 to 1000); " +
    "values: true adds each field's value map. Unmapped events contribute nothing to the network, " +
    "so close the gap with suggest_mappings and PUT /mappings (valueMap).",
  inputSchema: obj({
    orgId: S.org,
    event: { type: "string", description: "Only this event name" },
    sourcePath: { type: "string", description: "Only this JSON pointer, e.g. /category" },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    values: { type: "boolean", description: "true adds each field's valueMap" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/mappings/coverage?${orgQuery(orgOf(a, c), {
        event: opt(a, "event"),
        sourcePath: opt(a, "sourcePath"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        values: a.values === true ? "true" : undefined,
      })}`,
    ),
};
