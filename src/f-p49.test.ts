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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ changed: true }));
const E = "01938c1e-5d2a-7a57-9a43-1c6f0e8d7b21";

describe("signal weights and excluded events (MK-45, MK-104)", () => {
  it("get_recommend_settings reads the org's settings", async () => {
    const f = ok();
    await call("get_recommend_settings", {}, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/recommend/settings?");
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("set_recommend_settings PUTs what it is given and refuses an empty call", async () => {
    const f = ok();
    const w = { popularity: { offer_made: 10 } };
    await call("set_recommend_settings", { signalWeights: w, sizeSystem: null }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/recommend/settings?");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ signalWeights: w, sizeSystem: null });
    const none = ok();
    await call("set_recommend_settings", {}, none);
    expect(none).not.toHaveBeenCalled();
  });

  it("event_exclude PATCHes one event, or the bulk route with a selector", async () => {
    const f = ok();
    await call("event_exclude", { eventId: E, excludeFrom: ["popularity"] }, f);
    let [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain(`/api/v1/events/${E}?`);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ excludeFrom: ["popularity"] });
    await call("event_exclude", { subject: "u1", excludeFrom: [], dryRun: true }, f);
    [url, init] = f.mock.calls[1] ?? [];
    expect(String(url)).toContain("/api/v1/events?");
    expect(String(url)).toContain("subject=u1");
    expect(String(url)).toContain("dryRun=1");
    expect(JSON.parse(String(init?.body))).toEqual({ excludeFrom: [] });
  });
});
