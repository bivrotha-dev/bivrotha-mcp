import { describe, expect, it, vi } from "vitest";
import type { Config } from "./server.ts";
import { tool } from "./tools/replace_event.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const E = "01938c1e-5d2a-7a57-9a43-1c6f0e8d7b21";
const P = "01938c1e-5d2a-7a57-9a43-1c6f0e8d7b22";

describe("replace_event (EV-101)", () => {
  it("PUTs the whole corrected event to the event's own route", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ eventId: E, status: "replaced" }));
    const out = await tool.run(
      { eventId: E, propertyId: P, eventName: "purchase", subject: { propertyIdScoped: "u1" } },
      { ...base, fetch: f },
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain(`http://a/api/v1/events/${E}?`);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      propertyId: P,
      eventName: "purchase",
      subject: { propertyIdScoped: "u1" },
      attributes: {},
    });
    expect(out).toMatchObject({ status: "replaced" });
  });

  it("is listed as a write tool that needs the event, property, name and subject", () => {
    expect(tool.access).toBe("write");
    expect((tool.inputSchema as { required: string[] }).required).toEqual([
      "eventId",
      "propertyId",
      "eventName",
      "subject",
    ]);
  });
});
