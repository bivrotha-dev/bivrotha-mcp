import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// PF-14: lookup_profile reads a profile as it was at a past time.
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "lookup_profile", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({}));

describe("lookup_profile at (PF-14)", () => {
  it("sends the time to the management API", async () => {
    const f = ok();
    await rpc({ subject: "account:900", at: "2026-12-01T10:00:00Z" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.origin + u.pathname).toBe("http://a/api/v1/profiles");
    expect(u.searchParams.get("at")).toBe("2026-12-01T10:00:00Z");
  });

  it("sends no time for a present read", async () => {
    const f = ok();
    await rpc({ subject: "account:900" }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.has("at")).toBe(false);
  });

  it("offers `at` as a text field", () => {
    const tool = TOOLS.find((t) => t.name === "lookup_profile");
    const props = (tool?.inputSchema as { properties: { at: { type: string } } })?.properties;
    expect(props.at.type).toBe("string");
  });
});
