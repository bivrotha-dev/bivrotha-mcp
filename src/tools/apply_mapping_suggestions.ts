import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "apply_mapping_suggestions",
  access: "write",
  toolset: "events",
  op: "POST /mappings/suggestions/apply",
  preview: (a) =>
    `Write the best taxonomy suggestion (score >= ${String(a.minScore ?? 0.5)}) of each unmatched value of ${String(a.eventName)} ${String(a.sourcePath)} into its value map.`,
  description:
    "Writes the best suggestion of each unmatched value of one event field into its valueMap " +
    "(POST /mappings/suggestions/apply), for suggestions scoring at least minScore (0.05 to 1, " +
    "default 0.5). Entries the map already has are kept. Answers added (value, taxonomyNodeId, " +
    "score) and the stored mapping, or mapping: null when nothing qualified. Read suggest_mappings " +
    "first; replace a wrong entry with PUT /mappings (valueMap).",
  inputSchema: obj(
    {
      orgId: S.org,
      eventName: { type: "string" },
      sourcePath: { type: "string", description: "e.g. /category" },
      minScore: { type: "number", minimum: 0.05, maximum: 1 },
    },
    ["eventName", "sourcePath"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/mappings/suggestions/apply?${orgQuery(orgOf(a, c))}`,
      post({
        eventName: str(a, "eventName"),
        sourcePath: str(a, "sourcePath"),
        ...(a.minScore === undefined ? {} : { minScore: a.minScore }),
      }),
    ),
};
