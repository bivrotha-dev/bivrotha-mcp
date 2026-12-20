import { describe, expect, it, vi } from "vitest";
import { tool as lookup } from "./consent_lookup.ts";
import { tool as proof } from "./consent_proof.ts";
import { MAX_ROWS, tool as setBatch } from "./set_consent_batch.ts";

const cfg = (f: typeof fetch, extra: Record<string, unknown> = {}) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "11111111-1111-4111-8111-111111111111",
  fetch: f,
  ...extra,
});

describe("consent_lookup (CS-20)", () => {
  it("posts the subjects and the region to /v1/consent/lookup", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ results: [] }));
    await lookup.run({ subjects: ["a", "b"], region: "FR" }, cfg(f));
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://e/v1/consent/lookup");
    expect(JSON.parse(String(init?.body))).toEqual({ subjects: ["a", "b"], region: "FR" });
  });
  it("refuses an empty list and more than 1000 subjects before sending", () => {
    const f = vi.fn<typeof fetch>();
    expect(() => lookup.run({}, cfg(f))).toThrow(/subjects is required/);
    expect(() => lookup.run({ subjects: Array(1001).fill("a") }, cfg(f))).toThrow(/at most/);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("set_consent_batch (CS-20)", () => {
  it("is sensitive, so it is gated by a confirmation, and previews how many people", () => {
    expect(setBatch.access).toBe("sensitive");
    expect(setBatch.preview?.({ rows: [{}, {}, {}] })).toMatch(/3 people/);
  });
  it("caps a call at 100 rows and checks each row before sending", async () => {
    const f = vi.fn<typeof fetch>();
    await expect(
      setBatch.run({ rows: Array(MAX_ROWS + 1).fill({ subject: "a" }) }, cfg(f)),
    ).rejects.toThrow(/at most 100/);
    await expect(setBatch.run({ rows: [{ grant: ["analytics"] }] }, cfg(f))).rejects.toThrow(
      /rows\[0\]\.subject/,
    );
    await expect(setBatch.run({ rows: [] }, cfg(f))).rejects.toThrow(/rows is required/);
    expect(f).not.toHaveBeenCalled();
  });
  it("posts the rows, and a dry run asks the edge to store nothing", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ accepted: 1, rejected: 0, rows: [] }, { status: 202 }),
    );
    const rows = [
      { subject: "a", grant: ["analytics"], collectedAt: "2025-03-01T10:00:00Z", id: "r1" },
    ];
    await setBatch.run({ rows }, cfg(f));
    await setBatch.run({ rows, dryRun: true }, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe("http://e/v1/consent/batch");
    expect(String(f.mock.calls[1]?.[0])).toBe("http://e/v1/consent/batch?dryRun=1");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ rows });
  });
});

describe("consent_proof (CS-17)", () => {
  it("reads the proof of one person on the management API", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ format: "bivrotha.consent-proof.v1" }),
    );
    await proof.run({ subject: "s17", propertyId: "22222222-2222-4222-8222-222222222222" }, cfg(f));
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/consent/subject/proof");
    expect(u.searchParams.get("subject")).toBe("s17");
    expect(u.searchParams.get("propertyId")).toBe("22222222-2222-4222-8222-222222222222");
  });
});
