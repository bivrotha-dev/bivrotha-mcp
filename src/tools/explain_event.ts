import { explainFate, type Fate } from "./_fate.ts";
import {
  edge,
  enc,
  explainVerdict,
  HttpError,
  mgmt,
  obj,
  opt,
  orgOf,
  orgQuery,
  S,
} from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "explain_event",
  access: "read",
  toolset: "debug",
  output: OUT.explain_event,
  description:
    "Why an event did or did not land: its fate from the edge when the server key is configured (stored, dropped by consent with the reason code, quarantined, failed, which purposes were kept and dropped), else accepted, rejected (with the reason and the fix) or not found, plus its schema. With a management token it first reads the debugger's trace (GET /debug/explain): the verdict (applied, dropped, quarantined, rejected, test, pending), the stage and reason code that decided it, and `fix`. Give eventId (best) or event name.",
  inputSchema: obj({ orgId: S.org, eventId: S.str, event: S.str }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const eventId = opt(a, "eventId");
    const event = opt(a, "event");
    if (!eventId && !event) throw new Error("eventId or event is required");
    const schemaOf = (name: string | undefined) =>
      name
        ? mgmt(c, `/schemas?${orgQuery(org, { event: name })}`).catch((e: unknown) =>
            e instanceof HttpError && e.status === 404 ? "no schema registered" : null,
          )
        : Promise.resolve(null);
    const nameOf = async (id: string) =>
      c.apiKey && c.propertyId
        ? (
            (await edge(c, `/v1/events/${enc(id)}`).catch(() => null)) as {
              event?: Fate;
            } | null
          )?.event?.eventName
        : undefined;
    // DX-95: the trace the edge and the engine wrote, folded into a verdict, the reason and the fix
    if (eventId) {
      const x = await mgmt(c, `/debug/explain?${orgQuery(org, { eventId })}`).catch((e: unknown) =>
        e instanceof HttpError && e.status === 404 ? null : Promise.reject(e),
      );
      const v = x as { verdict?: string; stage?: string } | null;
      if (v?.verdict)
        return { status: v.verdict, ...v, schema: await schemaOf(await nameOf(eventId)) };
    }
    // the edge's own account of the event: the fate carries the reason, so nothing is guessed
    if (eventId && c.apiKey && c.propertyId) {
      const r = await edge(c, `/v1/events/${enc(eventId)}`).catch((e: unknown) =>
        e instanceof HttpError && e.status === 404 ? null : Promise.reject(e),
      );
      const fate = (r as { event?: Fate } | null)?.event;
      if (fate)
        return {
          status: fate.status,
          fate,
          ...explainFate(fate),
          schema: await schemaOf(fate.eventName),
        };
    }
    const r = (await mgmt(
      c,
      `/agents/events?${orgQuery(org, { eventId, event, minutes: "1440", limit: "20" })}`,
    )) as Parameters<typeof explainVerdict>[0];
    const verdict = explainVerdict(r, eventId);
    const name = event ?? (verdict.status !== "not_found" ? verdict.event.eventName : undefined);
    return { ...verdict, schema: await schemaOf(name) };
  },
};
