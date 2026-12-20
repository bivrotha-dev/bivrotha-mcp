import { describe, expect, it, vi } from "vitest";
import { explainFate } from "./_fate.ts";
import { tool as explain } from "./explain_event.ts";
import { tool as fates } from "./get_event_fates.ts";
import { tool as list } from "./list_events.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  fetch: f,
});
const reply = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));

describe("event receipts tools (EV-31, EV-32, EV-34)", () => {
  it("list_events sends every filter to the edge", async () => {
    const f = reply({ events: [], nextCursor: null });
    await list.run(
      {
        status: "quarantined",
        eventName: "purchase",
        reason: "schema:",
        source: "shop-web",
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
        from: "2026-12-19T10:00:00Z",
        cursor: "c1",
        limit: 5,
      },
      cfg(f),
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.origin + u.pathname).toBe("http://e/v1/events");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      status: "quarantined",
      eventName: "purchase",
      reason: "schema:",
      source: "shop-web",
      traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      from: "2026-12-19T10:00:00Z",
      cursor: "c1",
      limit: "5",
    });
  });

  it("get_event_fates posts the ids and refuses 0 or more than 1000", async () => {
    const f = reply({ events: [], unknown: ["a"], clientIds: {} });
    await fates.run({ ids: ["a"] }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe("http://e/v1/events/fates");
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ ids: ["a"] });
    await expect(fates.run({ ids: [] }, cfg(f))).rejects.toThrow("1 to 1000");
    await expect(fates.run({ ids: Array(1001).fill("x") }, cfg(f))).rejects.toThrow("1 to 1000");
  });

  it("explain_event reads the fate: consent drop with the reason code and the fix", async () => {
    const fate = {
      id: "e1",
      status: "dropped",
      reason: "consent:no_consent_signal",
      eventName: "purchase",
      purposes: { claimed: ["analytics"], kept: [], dropped: ["analytics"] },
    };
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).includes("/v1/events/e1")
        ? Response.json({ event: fate })
        : Response.json({ message: "none" }, { status: 404 }),
    );
    const r = (await explain.run({ orgId: "o", eventId: "e1" }, cfg(f))) as {
      status: string;
      why: string;
      next: string;
    };
    expect(r.status).toBe("dropped");
    expect(r.why).toContain("no_consent_signal");
    expect(r.next).toContain("PUT /v1/consent/");
  });

  it("explainFate covers every status", () => {
    const e = (s: string, extra = {}) => explainFate({ id: "x", status: s, ...extra });
    const purposes = { claimed: ["a"], kept: ["a"], dropped: [] };
    expect(e("stored", { purposes }).why).toContain("kept: a");
    expect(e("processed", { reason: "duplicate", duplicateOf: "y" }).why).toContain("y");
    expect(e("dropped", { reason: "tombstoned" }).why).toContain("erased");
    expect(e("quarantined", { reason: "schema:schema_violation" }).next).toContain("schema");
    expect(e("quarantined", { reason: "policy:unknown_event" }).next).toContain("policy");
    expect(e("quarantined", { reason: "bot:ua:curl/" }).next).toContain("bot");
    expect(e("failed", { detail: ["store down"] }).why).toContain("store down");
    expect(e("queued").why).toContain("not consumed");
    expect(e("test").why).toContain("test event");
    expect(e("anonymous", { reason: "declined" }).why).toContain("declined");
  });
});
