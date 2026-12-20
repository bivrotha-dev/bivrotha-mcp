import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (method: string, params: unknown, f?: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), {
      ...base,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const call = (name: string, args: unknown, f: typeof fetch) =>
  rpc("tools/call", { name, arguments: args }, f);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("attribution beyond shop conversions (AJ-98)", () => {
  it("query_analytics reads any conversion with conditions, a value and a decay", async () => {
    const f = ok({ rows: [] });
    await call(
      "query_analytics",
      {
        kind: "attribution",
        conversion: "signup_completed",
        where: ["attr.plan:eq:pro", "country:in:DE,FR"],
        valueAttr: "attr.seats",
        model: "time_decay",
        halfLifeDays: 14,
        groupBy: "code",
      },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/analytics/attribution");
    expect(u.searchParams.getAll("where")).toEqual(["attr.plan:eq:pro", "country:in:DE,FR"]);
    expect(
      ["conversion", "valueAttr", "model", "halfLifeDays", "groupBy"].map((k) =>
        u.searchParams.get(k),
      ),
    ).toEqual(["signup_completed", "attr.seats", "time_decay", "14", "code"]);
  });

  it("query_analytics asks for touch paths", async () => {
    const f = ok({ rows: [] });
    await call(
      "query_analytics",
      { kind: "attribution_paths", conversion: "signup_completed", channel: "referral", limit: 10 },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/analytics/attribution/paths");
    expect([u.searchParams.get("channel"), u.searchParams.get("limit")]).toEqual([
      "referral",
      "10",
    ]);
  });

  it("get and put the attribution settings", async () => {
    const { tools } = (await rpc("tools/list", {})).result as {
      tools: { name: string; annotations?: { readOnlyHint?: boolean } }[];
    };
    expect(
      tools.find((t) => t.name === "get_attribution_settings")?.annotations?.readOnlyHint,
    ).toBe(true);
    expect(
      tools.find((t) => t.name === "put_attribution_settings")?.annotations?.readOnlyHint,
    ).toBeFalsy();
    const g = ok({ channelRules: [], codeParams: ["ref"] });
    await call("get_attribution_settings", {}, g);
    expect(new URL(String(g.mock.calls[0]?.[0])).pathname).toBe(
      "/api/v1/analytics/attribution/settings",
    );
    const f = ok({});
    const rules = [{ channel: "Community", when: { referrerHost: ["example-chat.com"] } }];
    await call("put_attribution_settings", { channelRules: rules, codeParams: ["ref"] }, f);
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({ channelRules: rules, codeParams: ["ref"] });
  });
});
