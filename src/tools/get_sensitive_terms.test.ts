import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const rpc = async (name: string, args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const LIST = { version: 2, updatedAt: "2026-12-19", categories: { children: [] } };
const ok = () => vi.fn<typeof fetch>(async () => Response.json(LIST));

describe("get_sensitive_terms", () => {
  it("reads the public list without a token", async () => {
    const f = ok();
    const res = await rpc("get_sensitive_terms", {}, f);
    expect(res.error).toBeUndefined();
    expect(JSON.stringify(res.result)).toContain("2026-12-19");
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/consent/sensitive-terms");
    expect(init?.headers).toBeUndefined();
  });

  it("passes the version it expects", async () => {
    const f = ok();
    await rpc("get_sensitive_terms", { version: 2 }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/consent/sensitive-terms?version=2");
  });
});

describe("put_schema_settings", () => {
  it("sends the fields that describe an item, and an empty map when none are given", async () => {
    const f = ok();
    const cfg = { token: "t", orgId: "o" };
    await rpc(
      "put_schema_settings",
      { eventName: "listing_view", subjectMatter: { title: "item", "items.brand": "item" } },
      f,
      cfg,
    );
    const init = f.mock.calls[0]?.[1];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      eventName: "listing_view",
      compatibility: "major",
      sensitive: {},
      // the interest-signal defaults the tool sends when none are given (PF-P10)
      interestSignal: "normal",
      interestSignalByRole: {},
      subjectMatter: { title: "item", "items.brand": "item" },
    });
    await rpc("put_schema_settings", { eventName: "search" }, f, cfg);
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body)).subjectMatter).toEqual({});
  });
});
