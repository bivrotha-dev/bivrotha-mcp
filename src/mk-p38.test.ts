import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// MK-57, MK-59, MK-60: campaign links, codes as touches, exposure.
const ORG = "00000000-0000-4000-8000-000000000001";
const cfg = (fetch: typeof globalThis.fetch): Config => ({
  apiUrl: "http://mk-p38",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: ORG,
  fetch,
});
const call = async (c: Config, name: string, args: object) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      c,
    )) ?? "null",
  );
const mutations = (f: ReturnType<typeof vi.fn<typeof fetch>>) =>
  f.mock.calls.filter(([, i]) => (i?.method ?? "GET") !== "GET");

describe("link and code tools", () => {
  it("registers the four tools in the analytics toolset with the right access", () => {
    const by = (n: string) => TOOLS.find((t) => t.name === n);
    expect(by("create_campaign_link")).toMatchObject({ access: "write", toolset: "analytics" });
    expect(by("put_attribution_codes")).toMatchObject({ access: "write", toolset: "analytics" });
    expect(by("list_campaign_links")).toMatchObject({ access: "read", toolset: "analytics" });
    expect(by("list_attribution_codes")).toMatchObject({ access: "read", toolset: "analytics" });
  });

  it("create_campaign_link posts the link without the org id in the body", async () => {
    const f = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/agents/me")
        ? Response.json({ capabilities: {} })
        : Response.json(
            { ref: "abc123XYZ", url: "https://x.test/?bv_ref=abc123XYZ" },
            { status: 201 },
          ),
    );
    const r = await call(cfg(f), "create_campaign_link", {
      touchType: "giveaway",
      touchId: "g1",
      destinationUrl: "https://x.test/",
    });
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ ref: "abc123XYZ" });
    const [url, init] = mutations(f)[0] ?? [];
    expect(String(url)).toMatch(/\/links\?.*orgId=/);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      touchType: "giveaway",
      touchId: "g1",
      destinationUrl: "https://x.test/",
    });
  });

  it("put_attribution_codes sends one code or a list", async () => {
    const f = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/agents/me")
        ? Response.json({ capabilities: {} })
        : Response.json({ codes: [] }),
    );
    await call(cfg(f), "put_attribution_codes", {
      code: "STREAM10",
      touchType: "creator",
      touchId: "cr_7",
    });
    const [url, init] = mutations(f)[0] ?? [];
    expect(String(url)).toMatch(/\/analytics\/attribution\/codes\?/);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      code: "STREAM10",
      touchType: "creator",
      touchId: "cr_7",
    });
  });

  it("the list tools pass their filters as a query", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ links: [], codes: [], nextCursor: null }),
    );
    await call(cfg(f), "list_campaign_links", { touchType: "giveaway", archived: true, limit: 5 });
    await call(cfg(f), "list_attribution_codes", { code: "stream10" });
    const urls = f.mock.calls.map(([u]) => String(u));
    expect(
      urls.some(
        (u) =>
          /\/links\?/.test(u) &&
          u.includes("touchType=giveaway") &&
          u.includes("archived=true") &&
          u.includes("limit=5"),
      ),
    ).toBe(true);
    expect(
      urls.some((u) => /\/analytics\/attribution\/codes\?/.test(u) && u.includes("code=stream10")),
    ).toBe(true);
  });
});
