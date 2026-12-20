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

describe("score reads and change rules (AJ-64, AJ-65)", () => {
  it("prediction_scores sends the filters and follows nextCursor with all", async () => {
    const f = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({ items: [{ subject: "a" }], total: 2, nextCursor: "c1" }),
      )
      .mockResolvedValueOnce(
        Response.json({ items: [{ subject: "b" }], total: 2, nextCursor: null }),
      );
    await call(
      "prediction_scores",
      { name: "churn", limit: 1, sort: "-score", minScore: 0.5, minPercentile: 70, all: true },
      f,
    );
    const first = new URL(String(f.mock.calls[0]?.[0]));
    expect(first.pathname).toBe("/api/v1/predictions/churn/scores");
    expect(
      ["limit", "sort", "minScore", "minPercentile"].map((k) => first.searchParams.get(k)),
    ).toEqual(["1", "-score", "0.5", "70"]);
    expect(new URL(String(f.mock.calls[1]?.[0])).searchParams.get("cursor")).toBe("c1");
  });

  it("prediction_score_history reads one subject's history", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ items: [], total: 0, nextCursor: null }),
    );
    await call("prediction_score_history", { name: "churn", subject: "u1", after: "x" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/predictions/churn/scores/history");
    expect([u.searchParams.get("subject"), u.searchParams.get("cursor")]).toEqual(["u1", "x"]);
  });

  it("set_profile_change_settings puts the per-model rules and profile_change_settings reads them", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ models: {} }));
    await call("set_profile_change_settings", { models: { churn: { bands: [0.3, 0.7] } } }, f);
    const init = f.mock.calls[0]?.[1];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      orgId: "o",
      models: { churn: { bands: [0.3, 0.7] } },
    });
    await call("profile_change_settings", {}, f);
    expect(new URL(String(f.mock.calls[1]?.[0])).pathname).toBe(
      "/api/v1/profiles/changes/settings",
    );
  });
});
