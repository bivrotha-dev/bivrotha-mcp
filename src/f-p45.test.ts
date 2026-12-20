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

describe("get_prediction_score (PF-93, PF-95)", () => {
  it("reads one score and adds history only when asked", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ status: "scored" }));
    await call("get_prediction_score", { name: "churn", subject: "u1", limit: 5 }, f);
    const plain = new URL(String(f.mock.calls[0]?.[0]));
    expect(plain.pathname).toBe("/api/v1/predictions/scores");
    expect([plain.searchParams.get("name"), plain.searchParams.get("subject")]).toEqual([
      "churn",
      "u1",
    ]);
    expect(plain.searchParams.get("history")).toBeNull();
    expect(plain.searchParams.get("limit")).toBeNull();
    await call(
      "get_prediction_score",
      { name: "churn", subject: "u1", history: true, limit: 5 },
      f,
    );
    const hist = new URL(String(f.mock.calls[1]?.[0]));
    expect([hist.searchParams.get("history"), hist.searchParams.get("limit")]).toEqual(["1", "5"]);
  });
});
