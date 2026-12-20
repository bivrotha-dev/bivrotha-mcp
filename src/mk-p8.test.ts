import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS, visibleTools } from "./server.ts";

// MK-97: group mode. A g1. token is the only credential; only store tools are served.
const TOKEN = "g1.payload.mac";
const info = (over: Partial<{ scopes: string[]; expiresAt: string }> = {}) => ({
  group: "store-1",
  scopes: ["group:read", "group:analytics"],
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
  ...over,
});
const cfg = (f: typeof fetch, extra: Partial<Config> = {}): Config => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "bvpat_secret",
  apiKey: "bvk_secret",
  propertyId: "p",
  orgId: "o",
  groupToken: TOKEN,
  fetch: f,
  ...extra,
});
const me = (over = {}) => Response.json(info(over));
const rpc = async (m: string, params: unknown, c: Config) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params }), c)) ?? "null",
  );

describe("group mode (MK-97)", () => {
  it("lists only store tools whose scope the token holds", async () => {
    const f = vi.fn<typeof fetch>(async () => me());
    const r = await rpc("tools/list", {}, cfg(f));
    const names = r.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "whoami",
        "get_store",
        "query_store_analytics",
        "store_analytics_series",
      ]),
    );
    expect(names).not.toContain("get_customer_relationship"); // group:relationship not held
    expect(names).not.toContain("put_group");
    expect(names).not.toContain("list_orgs");
    for (const n of names) expect(TOOLS.find((t) => t.name === n)?.group, n).toBe(true);
  });

  it("an ordinary connection never lists a store-only tool", () => {
    const c = { apiUrl: "a", edgeUrl: "e", token: "t" } as Config;
    expect(visibleTools(c).some((t) => t.groupOnly)).toBe(false);
  });

  it("a tool that is not a store tool is unknown, and nothing but the group token is sent", async () => {
    const f = vi.fn<typeof fetch>(async () => me());
    const r = await rpc("tools/call", { name: "list_orgs", arguments: {} }, cfg(f));
    expect(r.result?.isError ?? r.error).toBeTruthy();
    expect(JSON.stringify(r)).toMatch(/unknown tool/i);
    for (const [, init] of f.mock.calls) {
      const h = new Headers((init as RequestInit).headers);
      expect(h.get("authorization")).toBe(`Bearer ${TOKEN}`);
      expect(h.get("x-api-key") ?? "").not.toContain("bvk_");
      expect(h.get("x-bivrotha-client")).toMatch(/^mcp\//);
    }
  });

  it("the group comes from the token, never from the arguments", async () => {
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).endsWith("/v1/group-tokens/me") ? me() : Response.json({ groupId: "store-1" }),
    );
    await rpc("tools/call", { name: "get_store", arguments: { group: "store-2" } }, cfg(f));
    const urls = f.mock.calls.map((c) => String(c[0]));
    expect(urls).toContain("http://e/v1/groups/store-1");
    expect(urls.join()).not.toContain("store-2");
  });

  it("whoami answers the store, scopes and expiry", async () => {
    const f = vi.fn<typeof fetch>(async () => me());
    const r = await rpc("tools/call", { name: "whoami", arguments: {} }, cfg(f));
    expect(r.result.structuredContent).toMatchObject({
      group: "store-1",
      scopes: ["group:read", "group:analytics"],
    });
  });

  it("an expired token is one clear line and calls nothing", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("{}", { status: 401 }));
    const r = await rpc("tools/call", { name: "get_store", arguments: {} }, cfg(f));
    expect(r.result.isError).toBe(true);
    expect(JSON.stringify(r)).toContain("the store token expired; ask the platform for a new one");
  });

  it("filters are sent as repeated filter parameters", async () => {
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).endsWith("/me") ? me() : Response.json({ points: [] }),
    );
    await rpc(
      "tools/call",
      {
        name: "store_analytics_series",
        arguments: { event: "view", filters: ["country:eq:DE", "device:eq:ios"] },
      },
      cfg(f),
    );
    const url =
      f.mock.calls.map((c) => String(c[0])).find((u) => u.includes("/analytics/series")) ?? "";
    expect(new URL(url).searchParams.getAll("filter")).toEqual(["country:eq:DE", "device:eq:ios"]);
  });
});
