import { explainVerdict, HttpError, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "explain_event",
  access: "read",
  description:
    "Why an event did or did not land: accepted, rejected (with the reason and the fix) or not found, plus its schema. Give eventId (best) or event name.",
  inputSchema: obj({ orgId: S.org, eventId: S.str, event: S.str }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const eventId = opt(a, "eventId");
    const event = opt(a, "event");
    if (!eventId && !event) throw new Error("eventId or event is required");
    const r = (await mgmt(
      c,
      `/agents/events?${orgQuery(org, { eventId, event, minutes: "1440", limit: "20" })}`,
    )) as Parameters<typeof explainVerdict>[0];
    const verdict = explainVerdict(r, eventId);
    const name = event ?? (verdict.status !== "not_found" ? verdict.event.eventName : undefined);
    let schema: unknown = null;
    if (name)
      schema = await mgmt(c, `/schemas?${orgQuery(org, { event: name })}`).catch((e: unknown) =>
        e instanceof HttpError && e.status === 404 ? "no schema registered" : null,
      );
    return { ...verdict, schema };
  },
};
