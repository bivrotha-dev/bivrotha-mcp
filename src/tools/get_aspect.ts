import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_aspect",
  access: "read",
  description:
    "One aspect with its consent rules, outgoing/incoming relations (derived_from, implies, " +
    "correlates_with, ...) and the relation graph around it (GET /aspects/{key}; depth 1 or 2). " +
    "filledBy says who fills it: sent (only what you send), derived (from other aspects) or " +
    "counted (the platform counts it from standard events). An aspect the org defined itself, " +
    "x.<name>, answers with origin: org.",
  inputSchema: obj({ orgId: S.org, key: S.str, depth: { type: "integer" } }, ["key"]),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/${enc(str(a, "key"))}?${orgQuery(orgOf(a, c), {
        depth: a.depth === undefined ? undefined : String(a.depth),
      })}`,
    ),
};
