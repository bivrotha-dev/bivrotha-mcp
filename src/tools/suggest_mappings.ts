import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "suggest_mappings",
  access: "read",
  toolset: "events",
  op: "GET /mappings/suggestions",
  description:
    "For each value of an event field that no mapping rule matched yet, up to three taxonomy nodes " +
    "it looks like, with a score from 0 to 1 (GET /mappings/suggestions). event is required; " +
    "sourcePath limits it to one field; limit is values per field (1 to 1000, default 100); " +
    "minScore (0.05 to 1, default 0.35) is the lowest score suggested. Nothing is saved: use " +
    "apply_mapping_suggestions to write the best ones into the field's value map, or PUT /mappings " +
    "with valueMap to choose.",
  inputSchema: obj(
    {
      orgId: S.org,
      event: { type: "string" },
      sourcePath: { type: "string", description: "e.g. /category" },
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      minScore: { type: "number", minimum: 0.05, maximum: 1 },
    },
    ["event"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/mappings/suggestions?${orgQuery(orgOf(a, c), {
        event: str(a, "event"),
        sourcePath: opt(a, "sourcePath"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        minScore: a.minScore === undefined ? undefined : String(a.minScore),
      })}`,
    ),
};
