import { eventSelector, json, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue, exclusion (EV-10, EV-12, MK-104). */
export const tool: Tool = {
  name: "event_exclude",
  access: "write",
  toolset: "events",
  op: "PATCH /events/{eventId}",
  description:
    "Keep stored events out of aggregates after the fact, or put them back (excludeFrom: []). " +
    "excludeFrom names popularity (trending, popular, popular_in_segment, viewed_together), " +
    "co_purchase (bought_together), reputation (computed traits and the counters audiences read), " +
    "lookalike_outcomes and predictions. The event stays stored, in revenue and in the person's " +
    "own history. Popularity stops counting it at once and what was folded is taken back out; " +
    "counters are rebuilt; lookalike outcomes and predictions follow at their next nightly run. " +
    "Give eventId for one event, or subject or a from/to range (narrowed by propertyId and " +
    "eventName) for many, up to 10000; dryRun: true counts only. Replaces the earlier list.",
  inputSchema: obj(
    {
      orgId: S.org,
      eventId: S.uuid,
      subject: S.str,
      from: { type: "string", format: "date-time" },
      to: { type: "string", format: "date-time" },
      propertyId: S.property,
      eventName: S.str,
      excludeFrom: {
        type: "array",
        items: {
          enum: ["popularity", "co_purchase", "reputation", "lookalike_outcomes", "predictions"],
        },
        description: "The aggregates to keep the events out of; [] puts them back",
      },
      dryRun: { type: "boolean" },
    },
    ["excludeFrom"],
  ),
  run: (a, c) => {
    if (!Array.isArray(a.excludeFrom)) throw new Error("excludeFrom must be an array");
    const init = { method: "PATCH", ...json({ excludeFrom: a.excludeFrom }) };
    const id = opt(a, "eventId");
    const sel = eventSelector(a);
    // one event goes to its own route; a selector (with dryRun) to the bulk one
    if (id && !a.subject && !a.from && !a.to && !a.propertyId && !a.eventName)
      return mgmt(c, `/events/${encodeURIComponent(id)}?${orgQuery(orgOf(a, c))}`, init);
    const q = orgQuery(orgOf(a, c), { ...sel, dryRun: a.dryRun ? "1" : undefined });
    return mgmt(c, `/events?${q}`, init);
  },
};
