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

describe("recommend_query (RC-72, RC-Q10)", () => {
  it("posts the search to the management recommend route", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [] }));
    await call(
      "recommend_query",
      { subject: "s", query: "trail shoe", searchId: "s-1", catalog: "shop", offset: 20 },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/recommend?");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      subject: "s",
      query: "trail shoe",
      purpose: "personalization",
      searchId: "s-1",
      catalog: "shop",
      offset: 20,
    });
  });

  it("refuses a call without a query before any request", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("recommend_query", { subject: "s" }, f);
    expect(f).not.toHaveBeenCalled();
  });
});
