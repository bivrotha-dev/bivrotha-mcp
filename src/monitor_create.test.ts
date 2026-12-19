import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ id: "m1" }, { status: 201 }));
const channels = [{ kind: "email", to: "ops@example.com" }];

describe("monitor_create (OP-85)", () => {
  it("posts a silent monitor on a source", async () => {
    const f = ok();
    await call(
      "monitor_create",
      {
        name: "backend",
        sourceId: "2c3b8d3e-0d54-4d59-8c0a-3a9d4a1d1a11",
        rule: "silent",
        silentMinutes: 10,
        channels,
      },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/analytics/monitors");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      orgId: "o",
      name: "backend",
      target: { type: "source", sourceId: "2c3b8d3e-0d54-4d59-8c0a-3a9d4a1d1a11" },
      rule: "silent",
      silentMinutes: 10,
      channels,
    });
  });

  it("maps event and keyId to a target and needs exactly one target", async () => {
    const f = ok();
    await call("monitor_create", { name: "n", event: "signup", windowMinutes: 15, channels }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toMatchObject({
      target: { type: "event", event: "signup" },
      windowMinutes: 15,
    });
    const g = ok();
    const r = await call("monitor_create", { name: "n", event: "a", keyId: "k", channels }, g);
    expect(g).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).toContain("exactly one of event, sourceId and keyId");
  });

  it("source_stats passes bucket, since and until", async () => {
    const f = ok();
    await call(
      "source_stats",
      { id: "2c3b8d3e-0d54-4d59-8c0a-3a9d4a1d1a11", bucket: "5m", since: "2026-12-19T10:00:00Z" },
      f,
    );
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toContain("/sources/2c3b8d3e-0d54-4d59-8c0a-3a9d4a1d1a11/stats?");
    expect(url).toContain("bucket=5m");
    expect(url).toContain("since=2026-12-19T10%3A00%3A00Z");
  });
});
