import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: held events (EV-37). */
export const tool: Tool = {
  name: "list_held_events",
  access: "read",
  toolset: "events",
  op: "GET /events",
  description:
    "Events that were held back instead of stored, newest first: quarantined by the edge (reason policy:schema, bot:<check>) or the engine (schema:<code>), and dead letters (state failed, reason engine_failed). Filter by propertyId, state, eventName, reason prefix (policy:, schema:unknown_schema), source and a from/to time range. The answer has the page, nextCursor and counts by state and reason over the whole filter. Fix the cause (register the schema), then use replay_events with dryRun: true.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    state: { type: "string", enum: ["quarantined", "failed"] },
    eventName: S.str,
    reason: { type: "string", description: "Prefix of the reason, e.g. policy: or schema:" },
    source: S.str,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: (a, c) => {
    const extra: Record<string, string | undefined> = {};
    for (const k of [
      "propertyId",
      "state",
      "eventName",
      "reason",
      "source",
      "from",
      "to",
      "cursor",
    ])
      extra[k] = opt(a, k);
    // any list parameter selects the typed list; limit is always sent
    extra.limit = String(a.limit ?? 100);
    return mgmt(c, `/events?${orgQuery(orgOf(a, c), extra)}`);
  },
};
