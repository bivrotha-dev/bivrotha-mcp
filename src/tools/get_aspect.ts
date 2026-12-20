import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "get_aspect",
  access: "read",
  toolset: "events",
  op: "GET /aspects/{key}",
  description:
    "One aspect with its value schema (JSON Schema of the value: the shape to send), range, unit, " +
    "consent rules (requiresConsent), outgoing/incoming relations (derived_from, implies, " +
    "correlates_with, ...) and the relation graph around it (GET /aspects/{key}). depth is 1 or 2 " +
    "(anything else is a 400); types is a comma list of relation types to walk and return; " +
    "minWeight (0..1) keeps edges whose |weight| reaches it. Every edge has weight (-1..1, null " +
    "for types without one), origin (hand or generated) and rule; graph.truncated says the list " +
    "was cut. " +
    "filledBy says who fills it: sent (only what you send), derived (from other aspects) or " +
    "counted (the platform counts it from standard events). taxonomyNode is the network node an " +
    "affinity aspect stands for and fedBy ({source: interest, node | kind, within?}) says it is a " +
    "read-only projection of the person's interests: the engine writes it and a value sent for it is " +
    "dropped (null for any other aspect). An aspect the org defined itself, " +
    "x.<name>, answers with origin: org.",
  inputSchema: obj(
    {
      orgId: S.org,
      key: S.str,
      depth: { type: "integer", enum: [1, 2] },
      types: S.str,
      minWeight: { type: "number", minimum: 0, maximum: 1 },
    },
    ["key"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/aspects/${enc(str(a, "key"))}?${orgQuery(orgOf(a, c), {
        depth: a.depth === undefined ? undefined : String(a.depth),
        types: opt(a, "types"),
        minWeight: a.minWeight === undefined ? undefined : String(a.minWeight),
      })}`,
    ),
};
