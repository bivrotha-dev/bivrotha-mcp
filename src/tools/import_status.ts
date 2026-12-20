import { edge, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "import_status",
  access: "read",
  toolset: "events",
  op: "GET /v1/import/status",
  edge: true,
  description:
    "The backlog of imported (backfill) events, from the edge: queued (imported events the engine has not processed yet), oldestQueuedAt, processedLastMinute and estimatedSecondsToDrain (queued at the pace of the last minute; 0 when nothing waits, null when nothing was processed in the last minute). Imported events are processed after live events. A backfill that sends faster than the engine drains is refused with 429 rate_limited, scope import_backlog, once queued is above import.maxBacklogEvents of the limits; read this before sending the next chunk. Needs a server credential.",
  inputSchema: obj({}),
  run: (_a, c) => edge(c, "/v1/import/status"),
};
