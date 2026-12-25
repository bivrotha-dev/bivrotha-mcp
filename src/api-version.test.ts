import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";
import { apiVersionHeader, CONTRACT_DATE } from "./version.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "00000000-0000-4000-8000-000000000001",
};
const call = (name: string, args: object, f: typeof fetch) =>
  handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );
const headersOf = (f: ReturnType<typeof vi.fn>) =>
  ((f.mock.calls[0] as [string, RequestInit])[1].headers ?? {}) as Record<string, string>;

describe("API-Version (DX-85)", () => {
  it("the header is left out once the date is outside the retention window", () => {
    expect(apiVersionHeader(new Date("2028-12-19"))).toEqual({ "api-version": CONTRACT_DATE });
    expect(apiVersionHeader(new Date("2029-01-01"))).toEqual({});
  });

  it("the build's contract date is a date", () => {
    expect(CONTRACT_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("a management tool and an edge tool both send it", async () => {
    const m = vi.fn<typeof fetch>(async () => Response.json({ items: [], nextCursor: null }));
    await call("list_versions", { kind: "audiences", id: "p1/checkout" }, m);
    expect(headersOf(m)["api-version"]).toBe(CONTRACT_DATE);
    const e = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("send_test_event", { event: "x", test: true }, e);
    expect(headersOf(e)["api-version"]).toBe(CONTRACT_DATE);
  });
});
