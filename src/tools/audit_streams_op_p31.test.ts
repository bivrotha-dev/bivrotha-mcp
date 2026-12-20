import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };

async function call(name: string, args: object, f: typeof fetch, extra: Partial<Config> = {}) {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  return JSON.parse((await handleLine(line, { ...base, ...extra, fetch: f })) ?? "null");
}

describe("audit stream tools (OP-99)", () => {
  it("list_audit_streams keeps only the drains of the audit stream", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json([
        { id: "d1", stream: "requests" },
        { id: "d2", stream: "audit", lastSeq: 41 },
      ]),
    );
    const res = await call("list_audit_streams", {}, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe("/api/v1/log-drains");
    expect(JSON.parse(res.result.content[0].text)).toEqual([
      { id: "d2", stream: "audit", lastSeq: 41 },
    ]);
  });

  it("replay_audit_stream is sensitive: confirmation first, then POST /replay with afterSeq", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "d2", afterSeq: 0 }));
    const first = await call("replay_audit_stream", { id: "d2", afterSeq: 0 }, f);
    expect(f).not.toHaveBeenCalled();
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call("replay_audit_stream", { id: "d2", afterSeq: 0, confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/log-drains/d2/replay");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ afterSeq: 0 });
  });

  it("a read-only server lists the first and not the second", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = (
      JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }
    ).result.tools.map((t) => t.name);
    expect(names).toContain("list_audit_streams");
    expect(names).not.toContain("replay_audit_stream");
  });
});
