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

describe("network_received (IN-82)", () => {
  it("reads GET /network/received with the org, window and property", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ days: 7 }));
    await call("network_received", { days: 7, propertyId: "p1" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/network/received");
    expect([
      u.searchParams.get("orgId"),
      u.searchParams.get("days"),
      u.searchParams.get("propertyId"),
    ]).toEqual(["o", "7", "p1"]);
  });
});
