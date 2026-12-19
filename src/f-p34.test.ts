import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (args: unknown, f: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "config_drift", arguments: args },
      }),
      { ...base, ...extra, fetch: f },
    )) ?? "null",
  );

describe("config_drift (DX-68)", () => {
  it("reads GET /config/drift and returns the page", async () => {
    const page = {
      items: [{ kind: "audiences", name: "vip", editedVia: "token", editedBy: "u1" }],
      nextCursor: null,
    };
    const f = vi.fn<typeof fetch>(async () => Response.json(page));
    const r = await call({ limit: 50 }, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/config/drift?orgId=o&org=o&limit=50");
    expect(f.mock.calls[0]?.[1]?.method ?? "GET").toBe("GET");
    expect(JSON.parse(r.result.content[0].text)).toEqual(page);
  });

  it("is a read tool: listed and callable in read-only mode", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [], nextCursor: null }));
    const r = await call({}, f, { readOnly: true });
    expect(r.result.isError).toBeFalsy();
    expect(f).toHaveBeenCalledOnce();
  });
});
