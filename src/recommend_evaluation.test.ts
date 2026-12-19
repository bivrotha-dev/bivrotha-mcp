import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (name: string, args: unknown, f: typeof fetch) =>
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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const sent = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return {
    url: String(url),
    method: init?.method ?? "GET",
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};
const ID = "7f1c2a4e-3b5d-4e6f-8a9b-0c1d2e3f4a5b";

describe("recommend evaluation tools", () => {
  it("start posts the slot, the config, the baseline, days and k", async () => {
    const f = ok({ id: ID, status: "queued" });
    await rpc(
      "recommend_evaluation_start",
      {
        slot: "home",
        config: { rules: { boost: [{ field: "brand", value: "acme", weight: 2 }] } },
        days: 30,
        k: 10,
      },
      f,
    );
    expect(sent(f)).toEqual({
      url: "http://a/api/v1/recommend/evaluations?orgId=o&org=o",
      method: "POST",
      body: {
        slot: "home",
        config: { rules: { boost: [{ field: "brand", value: "acme", weight: 2 }] } },
        days: 30,
        k: 10,
      },
    });
  });

  it("start needs a slot or a config", async () => {
    const f = ok();
    const r = await rpc("recommend_evaluation_start", { days: 30 }, f);
    expect(f).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).toContain("give a slot, a config or both");
  });

  it("get reads one evaluation or the latest 50", async () => {
    const f = ok({});
    await rpc("recommend_evaluation_get", { evaluationId: ID }, f);
    await rpc("recommend_evaluation_get", {}, f);
    expect(sent(f, 0).url).toBe(`http://a/api/v1/recommend/evaluations/${ID}?orgId=o&org=o`);
    expect(sent(f, 1).url).toBe("http://a/api/v1/recommend/evaluations?orgId=o&org=o");
  });

  it("strategies passes the catalog", async () => {
    const f = ok([]);
    await rpc("recommend_strategies", { catalog: "shop" }, f);
    expect(sent(f).url).toBe("http://a/api/v1/recommend/strategies?orgId=o&org=o&catalog=shop");
  });
});
