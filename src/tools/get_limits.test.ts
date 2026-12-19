import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const rpc = async (f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_limits", arguments: {} },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const BODY = {
  rateLimits: {
    algorithm: "token_bucket",
    perReplica: true,
    buckets: [{ scope: "property", keyedBy: "property", ratePerSecond: 200, burst: 400 }],
  },
};

describe("get_limits tool", () => {
  it("reads the edge's limits without a key", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json(BODY));
    const res = await rpc(f);
    expect(res.error).toBeUndefined();
    expect(res.result.isError).toBeFalsy();
    expect(JSON.stringify(res.result)).toContain("token_bucket");
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://e/v1/limits");
    expect(init?.headers).toBeUndefined();
  });

  it("is a read tool, so a read-only server lists it", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const listed = JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } };
    expect(listed.result.tools.map((t) => t.name)).toContain("get_limits");
  });
});
