import { describe, expect, it, vi } from "vitest";
import { tool } from "./event_fate.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  fetch: f,
});

describe("event_fate waitMs (EV-19)", () => {
  it("sends waitMs to the one-event route", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ event: { id: "e1", status: "stored" } }),
    );
    await tool.run({ eventId: "e1", waitMs: 3000 }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe("http://e/v1/events/e1?waitMs=3000");
    await tool.run({ eventId: "e1" }, cfg(f));
    expect(String(f.mock.calls[1]?.[0])).toBe("http://e/v1/events/e1");
  });

  it("declares waitMs in the input schema", () => {
    const schema = tool.inputSchema as { properties: Record<string, { maximum?: number }> };
    expect(schema.properties.waitMs?.maximum).toBe(10000);
  });
});
