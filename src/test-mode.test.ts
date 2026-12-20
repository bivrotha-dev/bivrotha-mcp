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
const call = async (name: string, args: object, f: typeof fetch) =>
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
const headersOf = (f: ReturnType<typeof vi.fn>, i = 0) =>
  ((f.mock.calls[i] as [string, RequestInit])[1].headers ?? {}) as Record<string, string>;

describe("test mode (DX-94, DX-7)", () => {
  it("send_test_event and get_features list `test` and send X-Bivrotha-Test only when it is true", async () => {
    for (const n of ["send_test_event", "get_features"]) {
      const t = TOOLS.find((x) => x.name === n);
      expect(Object.keys((t?.inputSchema as { properties: object })?.properties)).toContain("test");
    }
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("send_test_event", { event: "x", test: true }, f);
    expect(headersOf(f)["x-bivrotha-test"]).toBe("1");
    const g = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("send_test_event", { event: "x" }, g);
    expect(headersOf(g)["x-bivrotha-test"]).toBeUndefined();
    const h = vi.fn<typeof fetch>(async () => Response.json({ features: [] }));
    await call("get_features", { subject: "s", purpose: "analytics", test: true }, h);
    expect(headersOf(h)["x-bivrotha-test"]).toBe("1");
  });

  it("update_property and update_key take testMode and send it", async () => {
    for (const n of ["update_property", "update_key"]) {
      const t = TOOLS.find((x) => x.name === n);
      expect(Object.keys((t?.inputSchema as { properties: object })?.properties)).toContain(
        "testMode",
      );
    }
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const id = "00000000-0000-4000-8000-000000000002";
    await call("update_key", { id, testMode: true }, f);
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toContain(`/api/v1/keys/${id}`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ testMode: true });
  });
});
