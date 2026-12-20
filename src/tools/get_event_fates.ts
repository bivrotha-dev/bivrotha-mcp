import { edge, obj, post, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "get_event_fates",
  access: "read",
  toolset: "events",
  op: "POST /v1/events/fates",
  edge: true,
  description:
    "The fates of up to 1000 event ids in one call (one rate-limit unit): what became of each, in the order given, plus the ids the edge has no event for. Any UUID is accepted; a non-v7 id is mapped like ingest maps it and clientIds says which is which.",
  inputSchema: obj(
    { ids: { ...strs, minItems: 1, maxItems: 1000, description: "Event ids (UUIDs)" } },
    ["ids"],
  ),
  run: async (a, c) => {
    const ids = Array.isArray(a.ids) ? a.ids.filter((x) => typeof x === "string") : [];
    if (!ids.length || ids.length > 1000) throw new Error("ids needs 1 to 1000 entries");
    return edge(c, "/v1/events/fates", post({ ids }));
  },
};
