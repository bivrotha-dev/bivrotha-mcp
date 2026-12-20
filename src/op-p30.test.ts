import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };
const rpc = async (params: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params }), {
      ...base,
      fetch: f,
    })) ?? "null",
  );

describe("debug_traces filters (OP-34)", () => {
  it("passes every filter to GET /debug/traces", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ traces: [], nextCursor: null }));
    const r = await rpc(
      {
        name: "debug_traces",
        arguments: {
          eventName: "order_paid",
          outcome: "dropped",
          stage: "consent",
          reason: "no_consent",
          requestId: "req-12345678",
          from: "2026-12-19",
          to: "2026-12-20",
          sort: "-at",
          cursor: "c1",
        },
      },
      f,
    );
    expect(r.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/debug/traces");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      orgId: "o1",
      eventName: "order_paid",
      outcome: "dropped",
      stage: "consent",
      reason: "no_consent",
      requestId: "req-12345678",
      from: "2026-12-19",
      to: "2026-12-20",
      sort: "-at",
      cursor: "c1",
    });
  });
});
