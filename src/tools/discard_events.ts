import { mgmt, obj, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: held events (EV-37). */
export const tool: Tool = {
  name: "discard_events",
  access: "write",
  toolset: "events",
  op: "POST /events/discard",
  // A dry run only counts; a discard cannot be undone.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Delete held events for good (${a.ids ? `${(a.ids as unknown[]).length} by id` : `matching ${JSON.stringify(a.filter)}`}); ` +
    "they cannot be released afterwards. Run with dryRun: true first to count.",
  description:
    "Delete held events (quarantined or dead-lettered) for good: name them by ids (up to 1000) or by a filter, never both. dryRun: true counts only; a real discard needs the user's confirmation (confirmationToken). Their fate reads 404 afterwards.",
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
    confirm: S.confirm,
  }),
  run: (a, c) => {
    const body = {
      ...(a.ids ? { ids: a.ids } : {}),
      ...(a.filter ? { filter: a.filter } : {}),
      dryRun: a.dryRun === true,
    };
    return mgmt(c, `/events/discard?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
