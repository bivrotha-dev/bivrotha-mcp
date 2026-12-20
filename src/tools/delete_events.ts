import { eventSelector, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: stored events: deletion, refunds, revenue (EV-10, EV-12, EV-102). */

/** Selector fields a URL cannot carry well (a list of ids, a filter on attributes) or that run as a job. */
const BODY_ONLY = ["eventIds", "attr", "async"] as const;

/** The selector as the POST /events/delete body: the DELETE /events fields plus EV-102's. */
function bodySelector(a: Record<string, unknown>): Record<string, unknown> {
  const pick = (k: string) => (typeof a[k] === "string" && a[k] ? { [k]: a[k] } : {});
  const keys = [
    "eventId",
    "subject",
    "from",
    "to",
    "propertyId",
    "eventName",
    "source",
    "sourceId",
  ];
  const sel = {
    ...keys.reduce((o, k) => Object.assign(o, pick(k)), {}),
    ...pick("importId"),
    ...pick("orderId"),
    ...(Array.isArray(a.eventIds) && a.eventIds.length ? { eventIds: a.eventIds } : {}),
    ...(a.attr && typeof a.attr === "object" ? { attr: a.attr } : {}),
  };
  if (!Object.keys(sel).some((k) => !["propertyId", "eventName", "source", "sourceId"].includes(k)))
    throw new Error(
      "give eventId, eventIds, subject, from and to, importId, orderId or attr (source, sourceId, propertyId and eventName only narrow)",
    );
  return sel;
}

export const tool: Tool = {
  name: "delete_events",
  access: "write",
  toolset: "events",
  op: "DELETE /events",
  destructive: true,
  // A dry run only counts; a real deletion cannot be undone.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Delete stored events matching ${JSON.stringify(bodySelector(a))} for good` +
    (a.async === true ? " (as a background job)" : "") +
    "; profiles, audiences and rollups are recomputed. Run with dryRun: true first to count.",
  description:
    "Delete stored events by eventId, eventIds (up to 1,000), subject (any identifier: every key of " +
    "the person is covered), a from/to range, importId (the events of one import run: the importId " +
    "POST /v1/import answered), orderId (every event that carries the order id) or attr (up to 5 " +
    "name: value pairs; needs from and to, subject or importId next to it), narrowed by propertyId, " +
    "eventName, source (the name of the source that sent the events) and sourceId. dryRun: true counts " +
    "only (matchedAtLeast when it stopped at 1,000,001); a real deletion needs the user's " +
    "confirmation (confirmationToken). One call deletes at most 10,000 events (413 too_many_events, " +
    "nothing deleted): with async: true it is queued as a job that deletes 5,000 at a time and the " +
    "answer is {jobId, status: queued, matched}; follow it with get_job until it has succeeded (its " +
    "result has deleted and deletionIds). A deletion by from/to range covers at most 31 days (repeat " +
    "it for the next range); the tool counts first with its own dry run and sends that count as the " +
    "API's confirm, so a count that changed in between is refused (confirm_mismatch). When the org " +
    "requires a second approver for events.delete (approvals on), the answer is approvalRequired with " +
    "the approvalId to get approved; call again with the same arguments once another member approved it.",
  inputSchema: obj({
    orgId: S.org,
    eventId: S.uuid,
    eventIds: { type: "array", items: S.uuid, maxItems: 1000 },
    subject: S.str,
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    propertyId: S.property,
    eventName: S.str,
    source: S.str,
    sourceId: S.str,
    importId: { type: "string", description: "the importId of an import run" },
    orderId: S.str,
    attr: {
      type: "object",
      description: "attribute name: value, at most 5; order_id means orderId",
      additionalProperties: { type: ["string", "number", "boolean"] },
    },
    async: { type: "boolean", description: "run as a job; read it with get_job" },
    dryRun: { type: "boolean" },
    confirm: S.confirm,
  }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const post = (extra: Record<string, unknown>) =>
      mgmt(c, `/events/delete?${orgQuery(org)}`, {
        method: "POST",
        body: JSON.stringify({ ...bodySelector(a), ...extra }),
      });
    // eventIds, attr, async, importId and orderId go through POST /events/delete
    const body =
      BODY_ONLY.some((k) => a[k] !== undefined) || opt(a, "importId") || opt(a, "orderId");
    const named =
      ["eventId", "subject", "importId", "orderId"].some((k) => opt(a, k)) || a.eventIds;
    if (body) {
      if (a.dryRun) return post({ dryRun: true });
      if (named || !(opt(a, "from") && opt(a, "to"))) return post({ async: a.async === true });
      // CS-73: a delete by range carries the count of a dry run over the same selector (`confirm`).
      const { matched } = (await post({ dryRun: true })) as { matched?: number };
      return post({ async: a.async === true, confirm: matched ?? 0 });
    }
    const sel = eventSelector(a);
    const del = (extra: Record<string, string | undefined>) =>
      mgmt(c, `/events?${orgQuery(org, { ...sel, ...extra })}`, { method: "DELETE" });
    if (a.dryRun || sel.eventId || sel.subject) return del({ dryRun: a.dryRun ? "1" : undefined });
    const { matched } = (await del({ dryRun: "1" })) as { matched?: number };
    return del({ confirm: String(matched ?? 0) });
  },
};
