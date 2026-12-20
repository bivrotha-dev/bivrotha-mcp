import { describe, expect, it, vi } from "vitest";
import { tool as explain } from "./explain_event.ts";
import { tool as record } from "./record_fixture.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const id = "0190f2b4-7a5c-7f3e-8d21-5c1b2a3d4e5f";

describe("the event debugger over MCP (DX-95, DX-96)", () => {
  it("explain_event answers with the debugger's verdict, reason and fix", async () => {
    const body = {
      verdict: "dropped",
      stage: "consent",
      reason: "opt_in_no_consent",
      fix: { cli: "bivrotha consent set <subject> --grant analytics", docs: "d" },
    };
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).includes("/api/v1/debug/explain")
        ? Response.json(body)
        : Response.json({ message: "none" }, { status: 404 }),
    );
    const r = (await explain.run({ eventId: id }, cfg(f))) as Record<string, unknown>;
    expect(String(f.mock.calls[0]?.[0])).toContain(`/api/v1/debug/explain?`);
    expect(String(f.mock.calls[0]?.[0])).toContain(`eventId=${id}`);
    expect(r).toMatchObject({ status: "dropped", reason: "opt_in_no_consent", fix: body.fix });
  });

  it("explain_event falls back when there is no trace", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ message: "x" }, { status: 404 }));
    await explain.run({ eventId: id }, cfg(f)).catch(() => undefined);
    expect(f.mock.calls.length).toBeGreaterThan(1);
  });

  it("record_fixture asks the server for a scrubbed fixture of one subject", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ version: 1, events: [] }));
    await record.run({ subject: "u1", propertyId: "p1", limit: 20 }, cfg(f));
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toContain("/api/v1/debug/fixture?");
    expect(url).toContain("subject=u1");
    expect(url).toContain("propertyId=p1");
    expect(url).toContain("limit=20");
    expect(url).not.toContain("scrub");
    await expect(record.run({}, cfg(f))).rejects.toThrow("subject");
  });
});
