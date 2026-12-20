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
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o", ...c, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ ok: true }));

describe("interest settings tools (PF-P17)", () => {
  it("get_interest_settings reads GET /interests/settings", async () => {
    const f = ok();
    const res = await rpc("get_interest_settings", {}, f);
    expect(res.error).toBeUndefined();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/interests/settings?orgId=o&org=o");
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("set_interest_settings sends the patch without orgId in the body", async () => {
    const f = ok();
    const patch = {
      eventWeights: { offer_made: 5, item_saved: null },
      afterPurchase: [{ node: "private/category/coat", mode: "satisfied", days: 30 }],
    };
    const res = await rpc("set_interest_settings", { orgId: "o", ...patch }, f);
    expect(res.error).toBeUndefined();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/interests/settings?orgId=o&org=o");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual(patch);
  });

  it("set_profile_change_settings carries the rules and kinds", async () => {
    const f = ok();
    const body = {
      interestRules: [{ prefix: "private/size/", threshold: null }],
      scoreDeltas: { churn: 0.05 },
      kindsDisabled: ["interest_dropped"],
    };
    await rpc("set_profile_change_settings", body, f);
    const init = f.mock.calls[0]?.[1];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toMatchObject(body);
  });
});
