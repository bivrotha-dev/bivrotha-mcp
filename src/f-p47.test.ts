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

describe("get_size_conversions (PF-59, PF-60)", () => {
  it("reads the table for a domain and keeps a scale only when given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ version: 1, rows: [] }));
    await call("get_size_conversions", { domain: "footwear", scale: "mens" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/aspects/size-conversions");
    expect([u.searchParams.get("domain"), u.searchParams.get("scale")]).toEqual([
      "footwear",
      "mens",
    ]);
    await call("get_size_conversions", { domain: "vintage_offsets" }, f);
    const v = new URL(String(f.mock.calls[1]?.[0]));
    expect(v.searchParams.get("domain")).toBe("vintage_offsets");
    expect(v.searchParams.get("scale")).toBeNull();
  });

  it("needs a domain", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const r = await call("get_size_conversions", {}, f);
    expect(JSON.stringify(r)).toContain("domain is required");
    expect(f).not.toHaveBeenCalled();
  });
});
