import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, lookalikeQuery } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (name: string, args: unknown, f: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { ...base, ...extra, fetch: f },
    )) ?? "null",
  );
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const sent = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return {
    url: String(url),
    method: init?.method ?? "GET",
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};

describe("lookalike tools", () => {
  it("lookalikeQuery builds the edge-shaped body", () => {
    expect(
      lookalikeQuery({
        context: { localHour: 21 },
        anonymousId: "a_1",
        consentPurposes: ["personalization_site"],
        scope: "auto",
        outcomes: ["conversion"],
        explain: true,
      }),
    ).toEqual({
      subject: { anonymousId: "a_1" },
      context: { localHour: 21 },
      consent: { purposes: ["personalization_site"] },
      scope: "auto",
      outcomes: ["conversion"],
      explain: true,
    });
    expect(lookalikeQuery({ accountId: "u", outcomes: [] })).toEqual({
      subject: { accountId: "u" },
    });
    expect(() => lookalikeQuery({ anonymousId: "a", accountId: "u" })).toThrow(/not both/);
    expect(() => lookalikeQuery({ scope: "galaxy" })).toThrow(/scope/);
  });

  it("lookalike_query posts to the management query route", async () => {
    const f = ok({ status: "ok", support: 214 });
    const r = await rpc("lookalike_query", { context: { utm: { source: "tiktok" } } }, f);
    expect(r.result.isError).toBeFalsy();
    expect(sent(f)).toEqual({
      url: "http://a/api/v1/lookalike/query?orgId=o&org=o",
      method: "POST",
      body: { context: { utm: { source: "tiktok" } } },
    });
    expect(r.result.content[0].text).toContain("214");
  });

  it("lookalike_seeds lists, adds and removes", async () => {
    const f = ok([]);
    await rpc("lookalike_seeds", { action: "list" }, f);
    await rpc(
      "lookalike_seeds",
      { action: "add", name: "VIPs", source: "segment", ref: "seg_1" },
      f,
    );
    await rpc("lookalike_seeds", { action: "remove", seedId: "sd/1" }, f);
    expect(sent(f, 0)).toMatchObject({
      url: "http://a/api/v1/lookalike/seeds?orgId=o&org=o",
      method: "GET",
    });
    expect(sent(f, 1)).toMatchObject({
      method: "POST",
      body: { name: "VIPs", source: "segment", ref: "seg_1" },
    });
    expect(sent(f, 2)).toMatchObject({
      url: "http://a/api/v1/lookalike/seeds/sd%2F1?orgId=o&org=o",
      method: "DELETE",
    });
    const bad = await rpc("lookalike_seeds", { action: "add", name: "x" }, f);
    expect(bad.result.isError).toBe(true);
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("lookalike_backtest runs and shows", async () => {
    const f = ok({ id: "bt_1" });
    await rpc("lookalike_backtest", { action: "run", params: { horizonDays: 30 } }, f);
    await rpc("lookalike_backtest", { action: "show", backtestId: "bt_1" }, f);
    expect(sent(f, 0)).toMatchObject({ method: "POST", body: { horizonDays: 30 } });
    expect(sent(f, 1)).toMatchObject({
      url: "http://a/api/v1/lookalike/backtests/bt_1?orgId=o&org=o",
      method: "GET",
    });
  });

  it("read-only mode keeps lookalike_query and hides the writers", async () => {
    const f = ok({ status: "ok" });
    expect((await rpc("lookalike_query", {}, f, { readOnly: true })).result).toBeDefined();
    const r = await rpc("lookalike_seeds", { action: "list" }, f, { readOnly: true });
    expect(r.error.message).toMatch(/not available/);
  });
});
