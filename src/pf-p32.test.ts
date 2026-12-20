import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );

describe("aspect coverage (PF-56)", () => {
  it("aspect_coverage sends only the filters that are set", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [] }));
    await call("aspect_coverage", { domain: "demographics", held: true, minProfiles: 10 }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/aspects/coverage");
    expect([
      u.searchParams.get("domain"),
      u.searchParams.get("held"),
      u.searchParams.get("minProfiles"),
    ]).toEqual(["demographics", "true", "10"]);
    expect(u.searchParams.has("sort")).toBe(false);
    expect(u.searchParams.has("cursor")).toBe(false);
  });
});
