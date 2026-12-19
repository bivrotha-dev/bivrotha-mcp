import { describe, expect, it, vi } from "vitest";
import { tool as fate } from "./event_fate.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  fetch: f,
});

describe("event_fate and W3C trace ids (DX-107)", () => {
  it("filters the newest events by trace id", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ events: [] }));
    await fate.run({ traceId: "4bf92f3577b34da6a3ce929d0e0e4736", status: "stored" }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://e/v1/events?status=stored&traceId=4bf92f3577b34da6a3ce929d0e0e4736",
    );
  });

  it("returns traceId and parentSpanId of a fate as the edge sent them", async () => {
    const body = {
      event: {
        id: "e1",
        status: "stored",
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
        parentSpanId: "00f067aa0ba902b7",
      },
    };
    const f = vi.fn<typeof fetch>(async () => Response.json(body));
    const out = JSON.stringify(await fate.run({ eventId: "e1" }, cfg(f)));
    expect(out).toContain("4bf92f3577b34da6a3ce929d0e0e4736");
    expect(out).toContain("00f067aa0ba902b7");
  });
});
