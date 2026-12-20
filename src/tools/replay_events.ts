import { mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: held events (EV-37). */
export const tool: Tool = {
  name: "replay_events",
  access: "write",
  toolset: "events",
  op: "POST /events/replay",
  // A dry run only counts; a release puts the events back into the pipeline.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Release held events (${a.ids ? `${(a.ids as unknown[]).length} by id` : `matching ${JSON.stringify(a.filter)}`}) ` +
    "back into the pipeline: the edge re-checks policy holds and the engine takes the rest again. Run with dryRun: true first to count.",
  description:
    "Release held events: name them by ids (up to 1000) or by a filter (propertyId, state, eventName, reason prefix, source, from, to), never both. The edge checks policy holds again with the property's current policy and the engine takes schema holds and dead letters again; stillHeld says what stayed and why. Bot holds stay held unless includeBot is true. dryRun: true counts without changing anything; a real release needs the user's confirmation (confirmationToken). Register the missing schema first.",
  inputSchema: obj({
    orgId: S.org,
    ids: { ...strs, maxItems: 1000 },
    filter: {
      type: "object",
      properties: {
        propertyId: S.property,
        state: { type: "string", enum: ["quarantined", "failed"] },
        eventName: S.str,
        reason: S.str,
        source: S.str,
        from: { type: "string", format: "date-time" },
        to: { type: "string", format: "date-time" },
      },
    },
    dryRun: { type: "boolean" },
    includeBot: { type: "boolean" },
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const body = {
      ...(a.ids ? { ids: a.ids } : {}),
      ...(a.filter ? { filter: a.filter } : {}),
      dryRun: a.dryRun === true,
      includeBot: a.includeBot === true,
    };
    return mgmt(c, `/events/replay?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
