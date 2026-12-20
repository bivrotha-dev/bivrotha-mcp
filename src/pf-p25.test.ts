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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ items: [] }));

describe("aspects mapping mode and usage (PF-38)", () => {
  it("aspect_usage sends only the filters that are set", async () => {
    const f = ok();
    await call("aspect_usage", { event: "page_view", outcome: "type_rejected", days: 7 }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/aspects/usage");
    expect([
      u.searchParams.get("event"),
      u.searchParams.get("outcome"),
      u.searchParams.get("days"),
    ]).toEqual(["page_view", "type_rejected", "7"]);
    expect(u.searchParams.has("key")).toBe(false);
  });

  it("put_schema_settings sends aspects, and null clears it; left out, the saved value stays", async () => {
    const f = ok();
    await call("put_schema_settings", { eventName: "x", aspects: "explicit" }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body)).aspects).toBe("explicit");
    await call("put_schema_settings", { eventName: "x", aspects: null }, f);
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body)).aspects).toBeNull();
    // only what was given (shared conformance: schema settings put); the API keeps the stored mode
    await call("put_schema_settings", { eventName: "x" }, f);
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).not.toHaveProperty("aspects");
  });
});
