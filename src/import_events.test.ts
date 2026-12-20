import { describe, expect, it, vi } from "vitest";
import { handleLine } from "./server.ts";

const cfg = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", apiKey: "k", propertyId: "p" };
const call = async (args: object, f: typeof fetch) => {
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "import_events", arguments: args },
    }),
    { ...cfg, fetch: f },
  );
  return JSON.parse(out ?? "{}") as {
    result: { content: { text: string }[]; isError?: boolean };
  };
};
const row = { event: "order_completed", occurredAt: "2026-06-01T09:00:00Z", accountId: "u_1" };

describe("import_events (EV-95, EV-98)", () => {
  it("imports with the default effects, only the rows that failed come back", async () => {
    const answer = { accepted: 1, rejected: 1, events: [{ index: 1, status: "rejected" }] };
    const f = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(answer)));
    const r = await call({ events: [row, { ...row, accountId: "u_2", props: { n: 1 } }] }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://e/v1/import?receipts=errors");
    const body = JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string);
    expect(body.events).toHaveLength(2);
    expect(body.events[0]).toMatchObject({
      eventName: "order_completed",
      occurredAt: "2026-06-01T09:00:00Z",
      subject: { accountId: "u_1" },
      purposes: ["PURPOSE_ANALYTICS"],
    });
    expect(body.events[0].effects).toBeUndefined();
    const out = JSON.parse(r.result.content[0]?.text ?? "{}");
    expect(out).toMatchObject({ accepted: 1, rejected: 1 });
  });

  it("sends effects, importId, dryRun and atomic as the query and a row's own effects", async () => {
    const f = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ valid: 1, events: [] })),
    );
    await call(
      {
        events: [{ ...row, effects: "none" }],
        effects: "profile_only",
        importId: "run 1",
        dryRun: true,
        atomic: true,
        receipts: "all",
      },
      f,
    );
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://e/v1/import?atomic=1&effects=profile_only&dryRun=1&importId=run+1&receipts=all",
    );
    const sent = JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string);
    expect(sent.events[0].effects).toBe("none");
  });

  it("refuses a row without a subject, a bad time or a bad effects before sending", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("{}"));
    for (const bad of [
      { event: "x", occurredAt: "2026-06-01T09:00:00Z" },
      { event: "x", occurredAt: "yesterday", accountId: "u" },
      { ...row, effects: "loud" },
    ]) {
      const r = await call({ events: [bad] }, f);
      expect(r.result.isError).toBe(true);
    }
    expect(f).not.toHaveBeenCalled();
  });
});
