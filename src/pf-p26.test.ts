import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "list_aspects", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );

describe("list_aspects: what the platform computes (PF-44, PF-Q10)", () => {
  it("sends computed as a comma list and auto as filled=auto", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [], nextCursor: null }));
    const r = await rpc({ computed: "rule,none", auto: true }, f);
    expect(r.result.isError).toBeUndefined();
    const q = new URL(String(f.mock.calls[0]?.[0])).searchParams;
    expect(q.get("computed")).toBe("rule,none");
    expect(q.get("filled")).toBe("auto");
  });
});
