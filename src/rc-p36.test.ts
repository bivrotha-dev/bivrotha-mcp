import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";
import { tool } from "./tools/recommend.ts";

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

describe("recommend explain and whyNot (RC-76)", () => {
  it("the schema names both, and the description says what they return", () => {
    const schema = tool.inputSchema as { properties: Record<string, { type?: string }> };
    const props = schema.properties;
    expect(props.explain?.type).toBe("boolean");
    expect(props.whyNot?.type).toBe("array");
    expect(tool.description).toContain("whyNot");
    expect(tool.description).toContain("reason.anchor");
  });

  it("posts both in the one recommend body", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [] }));
    const args = { subject: "acct-1", slot: "home", explain: true, whyNot: ["sku-2"] };
    await call("recommend", args, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/recommend?");
    expect(JSON.parse(String(init?.body))).toEqual({
      subject: "acct-1",
      slot: "home",
      explain: true,
      whyNot: ["sku-2"],
    });
  });
});
