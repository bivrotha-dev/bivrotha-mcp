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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ triggers: {} }));

describe("catalog triggers (RC-93)", () => {
  it("get_catalog_triggers reads the org's triggers", async () => {
    const f = ok();
    await call("get_catalog_triggers", {}, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/catalogs/triggers?");
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("catalog_triggers_get and catalog_triggers_set are the plan's names for the same two tools", async () => {
    const f = ok();
    await call("catalog_triggers_get", {}, f);
    expect(String(f.mock.calls[0]?.[0])).toContain("http://a/api/v1/catalogs/triggers?");
    const g = ok();
    const triggers = { item_sold: { enabled: false } };
    await call("catalog_triggers_set", { triggers }, g);
    expect(g.mock.calls[0]?.[1]?.method).toBe("PUT");
    expect(JSON.parse(String(g.mock.calls[0]?.[1]?.body))).toEqual({ triggers });
  });

  it("set_catalog_triggers PUTs what it is given and refuses an empty call", async () => {
    const f = ok();
    const triggers = { item_price_dropped: { enabled: true, minDropPct: 10 } };
    await call("set_catalog_triggers", { triggers }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/catalogs/triggers?");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ triggers });
    const none = ok();
    await call("set_catalog_triggers", {}, none);
    expect(none).not.toHaveBeenCalled();
  });
});
