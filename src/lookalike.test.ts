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

  it("lookalike_index reads the index and can leave the history out", async () => {
    const f = ok({ status: "ready", rowCap: 500000 });
    await rpc("lookalike_index", {}, f);
    await rpc("lookalike_index", { history: false }, f);
    expect(sent(f, 0).url).toContain("/lookalike/index?");
    expect(sent(f, 0).url).not.toContain("history=");
    expect(sent(f, 0).method).toBe("GET");
    expect(sent(f, 1).url).toContain("history=0");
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

  it("lookalike_seeds adds with an exclude group, previews and sets best_customers (RC-102)", async () => {
    const f = ok({});
    const aud = "11111111-1111-4111-8111-111111111111";
    await rpc(
      "lookalike_seeds",
      {
        action: "add",
        name: "Top",
        source: "top_percentile",
        definition: { metric: "orders", percentile: 80 },
        exclude: { source: "audience", ref: aud },
        blockWeights: { A: 0.5 },
      },
      f,
    );
    await rpc("lookalike_seeds", { action: "preview", source: "audience", ref: aud }, f);
    await rpc(
      "lookalike_seeds",
      { action: "set_best", definition: { metric: "aov", percentile: 95 } },
      f,
    );
    expect(sent(f, 0)).toMatchObject({
      method: "POST",
      body: {
        name: "Top",
        source: "top_percentile",
        definition: { metric: "orders", percentile: 80 },
        exclude: { source: "audience", ref: aud },
        blockWeights: { A: 0.5 },
      },
    });
    expect(sent(f, 1)).toMatchObject({
      url: "http://a/api/v1/lookalike/seeds/preview?orgId=o&org=o",
      method: "POST",
      body: { name: "preview", source: "audience", ref: aud },
    });
    expect(sent(f, 2)).toMatchObject({
      url: "http://a/api/v1/lookalike/seeds/best_customers?orgId=o&org=o",
      method: "PUT",
      body: { definition: { metric: "aov", percentile: 95 } },
    });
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

  it("lookalike_backtest takes weights or a preset, tunes, and reads the series", async () => {
    const f = ok({ id: "bt_2" });
    await rpc("lookalike_backtest", { action: "run", blockWeights: { F: 0.4 } }, f);
    await rpc("lookalike_backtest", { action: "run", blockWeightsPreset: "cold_start" }, f);
    await rpc(
      "lookalike_backtest",
      {
        action: "tune",
        metric: "auc",
        params: { horizonDays: 14 },
        candidates: [{ blockWeights: { A: 0.5 } }],
      },
      f,
    );
    await rpc(
      "lookalike_backtest",
      { action: "series", metric: "outcomes.sizes.hit_at_5", auto: true },
      f,
    );
    expect(sent(f, 0)).toMatchObject({ method: "POST", body: { blockWeights: { F: 0.4 } } });
    expect(sent(f, 1).body).toEqual({ blockWeightsPreset: "cold_start" });
    expect(sent(f, 2)).toMatchObject({
      url: "http://a/api/v1/lookalike/tune?orgId=o&org=o",
      method: "POST",
      body: { horizonDays: 14, metric: "auc", candidates: [{ blockWeights: { A: 0.5 } }] },
    });
    const s = sent(f, 3);
    expect(s.method).toBe("GET");
    expect(s.url).toContain("/lookalike/backtests/series?");
    expect(s.url).toContain("metric=outcomes.sizes.hit_at_5");
    expect(s.url).toContain("auto=true");
    const bad = await rpc("lookalike_backtest", { action: "nope" }, f);
    expect(JSON.stringify(bad)).toMatch(/run, show, tune or series/);
  });

  it("lookalike_budget reads today's budget, for one property when asked, in read-only mode too", async () => {
    const f = ok({ day: "2026-12-19", properties: [] });
    const r = await rpc("lookalike_budget", { propertyId: "p_1" }, f, { readOnly: true });
    expect(r.result.isError).toBeFalsy();
    expect(sent(f).method).toBe("GET");
    expect(sent(f).url).toBe("http://a/api/v1/lookalike/budget?orgId=o&org=o&propertyId=p_1");
    await rpc("lookalike_budget", {}, f);
    expect(sent(f, 1).url).toBe("http://a/api/v1/lookalike/budget?orgId=o&org=o");
  });

  it("read-only mode keeps lookalike_query and hides the writers", async () => {
    const f = ok({ status: "ok" });
    expect((await rpc("lookalike_query", {}, f, { readOnly: true })).result).toBeDefined();
    const r = await rpc("lookalike_seeds", { action: "list" }, f, { readOnly: true });
    expect(r.error.message).toMatch(/not available/);
  });
});

describe("0.4.0: score, paging, typed errors", () => {
  it("lookalike_score posts seed and subject to the edge", async () => {
    const f = ok({ score: 0.7, percentile: 91 });
    const r = await rpc("lookalike_score", { seed: "best_customers", accountId: "u1" }, f, {
      apiKey: "bvk_x",
      propertyId: "p",
    });
    expect(r.result.isError).toBeUndefined();
    expect(sent(f)).toMatchObject({
      url: "http://e/v1/lookalike/score",
      method: "POST",
      body: { seed: "best_customers", subject: { accountId: "u1" } },
    });
  });

  it("list_all follows nextCursor and keeps sort", async () => {
    const pages = [
      { rows: [{ id: 1 }], total: 2, nextCursor: "c1" },
      { rows: [{ id: 2 }], total: 2, nextCursor: null },
    ];
    const f = vi.fn<typeof fetch>(async () => Response.json(pages.shift()));
    const r = await rpc(
      "list_all",
      { path: "/audiences", query: { sort: "-createdAt" }, all: true },
      f,
    );
    expect(JSON.parse(r.result.content[0].text)).toEqual({
      items: [{ id: 1 }, { id: 2 }],
      total: 2,
      complete: true,
    });
    const u = new URL(sent(f, 1).url);
    expect(u.pathname).toBe("/api/v1/audiences");
    expect([u.searchParams.get("sort"), u.searchParams.get("cursor")]).toEqual([
      "-createdAt",
      "c1",
    ]);
  });

  it("list_aspects passes sensitivity", async () => {
    const f = ok({ items: [], nextCursor: null });
    await rpc("list_aspects", { search: "age", sensitivity: "special" }, f);
    expect(new URL(sent(f).url).searchParams.get("sensitivity")).toBe("special");
  });

  it("402, 403 and invalid_cursor come back as typed text", async () => {
    const err = (status: number, body: unknown) =>
      vi.fn<typeof fetch>(async () => Response.json(body, { status }));
    const r402 = await rpc(
      "list_aspects",
      {},
      err(402, {
        error: "plan_upgrade_required",
        feature: "aspects",
        requiredPlan: "growth",
        plan: "free",
      }),
    );
    expect(r402.result.isError).toBe(true);
    expect(r402.result.content[0].text).toContain(
      "plan_upgrade_required: aspects needs the growth plan",
    );
    const rc = await rpc(
      "list_aspects",
      { cursor: "x" },
      err(400, { error: "invalid_request", fields: [{ path: "cursor", rule: "invalid_cursor" }] }),
    );
    expect(rc.result.content[0].text).toContain("invalid_cursor:");
    const r403 = await rpc(
      "lookalike_score",
      { seed: "s", accountId: "u" },
      err(403, { error: "server_only" }),
      {
        apiKey: "bvk_x",
        propertyId: "p",
      },
    );
    expect(r403.result.content[0].text).toContain("server_only:");
  });
});

describe("RC-108, RC-111: explain on score, the audience of an item", () => {
  it("lookalike_score sends explain only when asked", async () => {
    const f = ok({ status: "ok", score: 0.7, percentile: 91 });
    await rpc("lookalike_score", { seed: "s", accountId: "u1", explain: true }, f, {
      apiKey: "bvk_x",
      propertyId: "p",
    });
    expect(sent(f).body).toMatchObject({ seed: "s", explain: true });
    const g = ok({ status: "ok", score: 0.7, percentile: 91 });
    await rpc("lookalike_score", { seed: "s", accountId: "u1" }, g, {
      apiKey: "bvk_x",
      propertyId: "p",
    });
    expect(sent(g).body).not.toHaveProperty("explain");
  });

  it("lookalike_item_audience posts the item to the management API, in read-only mode too", async () => {
    const f = ok({ status: "insufficient_support" });
    const r = await rpc(
      "lookalike_item_audience",
      { orgId: "o1", catalog: "shop", itemId: "sku-1", minCosine: 0.7 },
      f,
      { readOnly: true },
    );
    expect(r.result.isError).toBeUndefined();
    const s = sent(f);
    expect(s.url).toContain("/lookalike/item-audience?");
    expect(s.method).toBe("POST");
    expect(s.body).toEqual({ catalog: "shop", itemId: "sku-1", minCosine: 0.7 });
  });
});
