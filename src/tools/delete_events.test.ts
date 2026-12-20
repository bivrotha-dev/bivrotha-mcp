import { describe, expect, it, vi } from "vitest";
import { tool } from "./delete_events.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const id = "0190f2b4-7a5c-7f3e-8d21-5c1b2a3d4e5f";

const fake = (answer: unknown) => vi.fn<typeof fetch>(async () => Response.json(answer));
const sent = (f: ReturnType<typeof fake>, n = 0) => {
  const [u, init] = f.mock.calls[n] ?? [];
  return {
    url: String(u),
    method: init?.method,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};

describe("delete_events (EV-102)", () => {
  it("eventIds, orderId and async post to /events/delete", async () => {
    const f = fake({ jobId: "j1", status: "queued", matched: 2 });
    await tool.run({ eventIds: [id], async: true }, cfg(f));
    expect(sent(f)).toMatchObject({ method: "POST", body: { eventIds: [id], async: true } });
    expect(sent(f).url).toContain("/api/v1/events/delete?");
    await tool.run({ orderId: "o9" }, cfg(f));
    expect(sent(f, 1).body).toMatchObject({ orderId: "o9", async: false });
  });

  it("importId and attr are body fields, and a dry run only counts", async () => {
    const f = fake({ matched: 4 });
    await tool.run({ importId: "imp1", dryRun: true }, cfg(f));
    expect(sent(f).body).toMatchObject({ importId: "imp1", dryRun: true });
    await tool.run({ subject: "u1", attr: { coupon: "X" } }, cfg(f));
    expect(sent(f, 1).body).toMatchObject({ subject: "u1", attr: { coupon: "X" } });
  });

  it("a range with a body field counts first and sends that count as confirm", async () => {
    const f = fake({ matched: 7 });
    await tool.run(
      { from: "2026-01-01T00:00:00Z", to: "2026-01-02T00:00:00Z", async: true },
      cfg(f),
    );
    expect(sent(f, 0).body).toMatchObject({ dryRun: true });
    expect(sent(f, 1).body).toMatchObject({ async: true, confirm: 7 });
  });

  it("refuses a selector that only narrows", async () => {
    await expect(tool.run({ source: "pos", async: true }, cfg(fake({})))).rejects.toThrow(
      /give eventId/,
    );
  });
});
