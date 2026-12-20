import { describe, expect, it, vi } from "vitest";
import { HttpError } from "./_lib.ts";
import { resyncHint } from "./_resync.ts";
import { tool } from "./profile_changes.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o1",
  fetch: f,
  sleep: async () => {},
});
const gone = JSON.stringify({
  error: "cursor_expired",
  message: "changes before 2026-12-13T08:00:00Z were removed after 7 days; continue from after=40",
  resyncFrom: { after: "40", at: "2026-12-13T08:00:00Z" },
  retentionDays: 7,
});

describe("profile_changes with an expired cursor (PF-108)", () => {
  it("is a tool error that says where to continue", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response(gone, { status: 410 }));
    const e = await Promise.resolve(tool.run({ after: "1" }, cfg(f))).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(Error);
    const text = (e as Error).message;
    expect(text).toContain("cursor_expired");
    expect(text).toContain("after=40");
    expect(text).toContain("Read the people you follow again");
  });

  it("an answer is passed through, other errors are left alone", async () => {
    const ok = vi.fn<typeof fetch>(async () => Response.json({ changes: [], next: "0" }));
    expect(await tool.run({}, cfg(ok))).toEqual({ changes: [], next: "0" });
    const other = new HttpError(403, JSON.stringify({ error: "server_only" }));
    expect(resyncHint(other)).toBe(other);
    const plain = new Error("boom");
    expect(resyncHint(plain)).toBe(plain);
  });
});
