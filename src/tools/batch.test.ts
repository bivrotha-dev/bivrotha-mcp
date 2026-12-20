import { describe, expect, it, vi } from "vitest";
import { handleLine } from "../server.ts";

const call = async (args: Record<string, unknown>, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "batch", arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch: f },
    )) ?? "null",
  );

describe("batch tool (DX-88)", () => {
  it("sends atomic and dryRun in the body and the key as the Idempotency-Key header", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ ok: true, atomic: true, committed: false, dryRun: true, results: [] }),
    );
    const res = await call(
      {
        requests: [{ method: "PUT", path: "/flags/a?orgId=o", body: { key: "a" } }],
        atomic: true,
        dryRun: true,
        idempotencyKey: "k1",
      },
      f,
    );
    expect(res.error).toBeUndefined();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/batch");
    expect((init?.headers as Record<string, string>)?.["idempotency-key"]).toBe("k1");
    expect(JSON.parse(String(init?.body))).toEqual({
      requests: [{ method: "PUT", path: "/flags/a?orgId=o", body: { key: "a" } }],
      atomic: true,
      dryRun: true,
    });
  });

  it("asks for confirmation before a real write, not for a dry run or a read", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ ok: true, results: [] }));
    const write = { requests: [{ method: "DELETE", path: "/flags/a" }] };
    const asked = await call(write, f);
    expect(JSON.stringify(asked.result)).toContain("confirm");
    expect(f).not.toHaveBeenCalled();
    await call({ ...write, dryRun: true }, f);
    await call({ requests: [{ method: "GET", path: "/limits" }] }, f);
    expect(f).toHaveBeenCalledTimes(2);
  });
});
