import { describe, expect, it, vi } from "vitest";
import type { Config } from "./server.ts";
import { tool } from "./tools/test_destination.ts";

const O = "0b9f3c1e-5d2a-4a57-9a43-1c6f0e8d7b21";
const cfg = (f: typeof fetch): Config => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: O,
  fetch: f,
});

describe("test_destination (CS-65)", () => {
  it("is sensitive (needs confirmation) and says which kind of send it is", () => {
    expect(tool.access).toBe("sensitive");
    expect(tool.preview?.({ id: "d1" })).toMatch(/synthetic/);
    expect(tool.preview?.({ id: "d1", subject: "account:u1" })).toMatch(/account:u1.*consent/);
  });
  it("posts an empty body for a synthetic test and the subject for a real one", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ ok: true }));
    await tool.run({ id: "d/1" }, cfg(f));
    await tool.run({ id: "d1", subject: "account:u1", event: { name: "purchase" } }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe(
      `http://a/api/v1/destinations/d%2F1/test?orgId=${O}&org=${O}`,
    );
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({});
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body))).toEqual({
      event: { name: "purchase" },
      subject: "account:u1",
    });
  });
});
