import { call, edge, obj } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "edge_limits",
  access: "read",
  toolset: "billing",
  output: OUT.edge_limits,
  description:
    "Every limit the edge enforces now (GET /v1/limits): body, batch and attribute caps, `rate.scopes` " +
    "(each bucket, its refill, burst and who it applies to: browser or server), `serverBatch` (up to " +
    "1,000 events per batch with a server credential), `import`, `lookalike` and `ids` (length and count " +
    "limits of subject ids, identifiers and attribute keys; null means no cap of its own). When " +
    "BIVROTHA_API_KEY and BIVROTHA_PROPERTY_ID are set the answer also has a `credential` block: this " +
    "key's scopes, mode, event policy (including `oversize`) and how much of each rate bucket is left. " +
    "A wrong key answers 401, so this also checks a deploy's credentials. It takes nothing from a bucket.",
  inputSchema: obj({}),
  run: (_a, c) =>
    c.apiKey && c.propertyId
      ? edge(c, "/v1/limits")
      : call(c, `${c.edgeUrl}/v1/limits`, {}),
};
