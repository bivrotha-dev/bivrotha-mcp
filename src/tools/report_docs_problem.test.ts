import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const rpc = async (args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "report_docs_problem", arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const RECEIPT = { id: "0b6f1f6e-3c1d-4f0e-9a52-6a8f1f2f7a10", status: "received" };
const ok = () => vi.fn<typeof fetch>(async () => Response.json(RECEIPT, { status: 201 }));
const ARGS = {
  page: "quickstart",
  kind: "wrong",
  message: "step 3 names a flag that does not exist",
};

describe("report_docs_problem tool", () => {
  it("posts the report to the public route without a token", async () => {
    const f = ok();
    const res = await rpc({ ...ARGS, sdk: "@bivrotha/node", sdkVersion: "0.4.1" }, f);
    expect(res.error).toBeUndefined();
    expect(res.result.isError).toBeFalsy();
    expect(JSON.stringify(res.result)).toContain(RECEIPT.id);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/docs/feedback");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "content-type": "application/json" });
    expect(JSON.parse(String(init?.body))).toEqual({
      ...ARGS,
      sdk: "@bivrotha/node",
      sdkVersion: "0.4.1",
    });
  });

  it("refuses an unknown kind before any call", async () => {
    const f = ok();
    const res = await rpc({ ...ARGS, kind: "rude" }, f);
    expect(res.result.isError).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });

  it("reports the rate limit as an error the agent can read", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ error: "rate_limited", retryAfter: 120 }, { status: 429 }),
    );
    const res = await rpc(ARGS, f);
    expect(res.result.isError).toBe(true);
    expect(JSON.stringify(res.result)).toContain("rate_limited");
  });

  it("is a write tool, so a read-only server does not list it", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const listed = JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } };
    expect(listed.result.tools.map((t) => t.name)).not.toContain("report_docs_problem");
  });
});
