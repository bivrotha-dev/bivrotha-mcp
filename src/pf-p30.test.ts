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
const url = (f: ReturnType<typeof ok>) => new URL(String(f.mock.calls[0]?.[0]));

describe("aspect search and filters (PF-51, PF-55, PF-Q13)", () => {
  it("search_aspects asks GET /aspects/search with q, limit and domain", async () => {
    const f = ok({ query: { text: "reseller", terms: ["reseller"] }, items: [] });
    const r = await rpc(
      "search_aspects",
      { q: "reseller", limit: 5, domain: "marketplace_seller,resale_secondhand" },
      f,
    );
    expect(r.result.isError).toBeUndefined();
    const u = url(f);
    expect(u.pathname).toBe("/api/v1/aspects/search");
    expect([
      u.searchParams.get("q"),
      u.searchParams.get("limit"),
      u.searchParams.get("domain"),
    ]).toEqual(["reseller", "5", "marketplace_seller,resale_secondhand"]);
  });

  it("search_aspects needs q", async () => {
    const r = await rpc("search_aspects", {}, ok());
    expect(r.result?.isError ?? r.error).toBeTruthy();
  });

  it("list_aspects sends the filters, booleans as text, and compact as a field list", async () => {
    const f = ok({ items: [], nextCursor: null });
    await rpc(
      "list_aspects",
      {
        purposes: "advertising",
        sources: "declared",
        type: "enum,multi_enum",
        pii: "none",
        explicitConsent: false,
        overridden: true,
        enabled: true,
        compact: true,
        relations: true,
        sort: "-label",
      },
      f,
    );
    const q = Object.fromEntries(url(f).searchParams);
    expect(q).toMatchObject({
      purposes: "advertising",
      sources: "declared",
      type: "enum,multi_enum",
      pii: "none",
      explicitConsent: "false",
      overridden: "true",
      enabled: "true",
      relations: "1",
      sort: "-label",
    });
    expect(q.fields?.split(",")).toEqual(
      expect.arrayContaining(["key", "type", "values", "sources"]),
    );
  });

  it("an explicit fields list wins over compact", async () => {
    const f = ok({ items: [], nextCursor: null });
    await rpc("list_aspects", { fields: "key,type", compact: true }, f);
    expect(url(f).searchParams.get("fields")).toBe("key,type");
  });
});
