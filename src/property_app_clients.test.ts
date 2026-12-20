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
        params: { name: "property_app_clients_set", arguments: args },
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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ mode: "attested" }));

describe("property_app_clients_set (CS-80)", () => {
  it("PUTs the mode and the apps to /properties/{id}/app-clients", async () => {
    const f = ok();
    const clients = [
      {
        platform: "ios",
        appId: "com.example.app",
        attestation: { provider: "ios_attest", teamId: "ABCDE12345" },
      },
    ];
    await call({ propertyId: P, mode: "attested", clients }, f);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/properties/${P}/app-clients`);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ orgId: "o", mode: "attested", clients });
  });

  it("no clients means an empty list, and confirm sends x-confirm-environment", async () => {
    const f = ok();
    await confirmed({ propertyId: P, mode: "open", confirm: true }, f);
    const init = f.mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({ orgId: "o", mode: "open", clients: [] });
    const headers = (init?.headers ?? {}) as Record<string, string>;
    expect(headers["x-confirm-environment"]).toBe("prod");
  });
});
