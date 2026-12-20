import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const P = "11111111-1111-1111-1111-111111111111";
const call = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "update_property", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
/** The agent's two steps (the plan item of the confirmation token): ask, then repeat with the token issued. */
const confirmed = async (args: Record<string, unknown>, f: typeof fetch) => {
  const first = await call(args, f);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call({ ...args, confirmationToken }, f);
};
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ ok: true }));

describe("update_property origins (F-P31)", () => {
  it("origins alone go to PUT /properties/{id}/origins and nothing else is sent", async () => {
    const f = ok();
    await call({ propertyId: P, origins: { add: ["native", "tauri://localhost"] } }, f);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/properties/${P}/origins`);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      orgId: "o",
      add: ["native", "tauri://localhost"],
    });
  });

  it("a prod change sends x-confirm-environment when confirmed", async () => {
    const f = ok();
    await confirmed({ propertyId: P, origins: { remove: ["native"] }, confirm: true }, f);
    const headers = f.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers["x-confirm-environment"]).toBe("prod");
  });

  it("without origins only the property fields are sent", async () => {
    const f = ok();
    await call({ propertyId: P, environment: "dev" }, f);
    expect(f).toHaveBeenCalledTimes(1);
    expect(String(f.mock.calls[0]?.[0])).toContain(`/properties/${P}?`);
  });
});
