import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "00000000-0000-4000-8000-000000000001",
};
const call = (args: object, f: typeof fetch) =>
  handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_features", arguments: args },
    }),
    { ...base, fetch: f },
  );

describe("edge read deadline (OP-63)", () => {
  it("get_features lists timeoutMs (20..3000) and passes it to the edge", async () => {
    const t = TOOLS.find((x) => x.name === "get_features");
    const p = (t?.inputSchema as { properties: Record<string, { minimum?: number }> })?.properties;
    expect([p.timeoutMs?.minimum]).toEqual([20]);
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ features: [], fallback: "deadline", personalized: false }),
    );
    await call({ subject: "s", purpose: "analytics", timeoutMs: 150 }, f);
    expect(String(f.mock.calls[0]?.[0])).toContain("timeoutMs=150");
  });

  it("sends no timeoutMs when none is given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ features: [] }));
    await call({ subject: "s", purpose: "analytics" }, f);
    expect(String(f.mock.calls[0]?.[0])).not.toContain("timeoutMs");
  });
});
