import { describe, expect, it, vi } from "vitest";
import { tool as override } from "./override_aspect.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});

describe("override_aspect guidance (MK-96)", () => {
  it("sends the guidance, and null to clear it", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const guidance = {
      when: { op: "gte", value: 3 },
      text: "Do not agree to move the payment off the platform.",
      level: "high",
    };
    await override.run({ key: "fraud.circumvention_attempts", guidance }, cfg(f));
    await override.run({ key: "fraud.circumvention_attempts", guidance: null }, cfg(f));
    const [u, init] = f.mock.calls[0] as [string, RequestInit];
    expect(String(u)).toMatch(/\/api\/v1\/aspects\/fraud\.circumvention_attempts\/override\?/);
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({ guidance });
    expect(JSON.parse(String((f.mock.calls[1] as [string, RequestInit])[1].body))).toEqual({
      guidance: null,
    });
  });

  it("declares guidance in its input and shows it in the preview", () => {
    expect(JSON.stringify(override.inputSchema)).toContain('"guidance"');
    expect(override.preview?.({ key: "k", guidance: { level: "high" } })).toContain("guidance");
  });
});
