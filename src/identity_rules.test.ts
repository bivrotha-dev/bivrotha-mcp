import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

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
/** Ask, then repeat with the token the server issued. */
const confirmed = async (name: string, args: object, f: typeof fetch) => {
  const first = await call(name, args, f);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call(name, { ...args, confirmationToken }, f);
};
const ok = () => vi.fn<typeof fetch>(async () => Response.json({}));

describe("set_identity_rules (PF-22)", () => {
  it("lists sharedDeviceWeight as a number from 0 to 1", () => {
    const t = TOOLS.find((x) => x.name === "set_identity_rules");
    const p = (t?.inputSchema as { properties: Record<string, unknown> })?.properties;
    expect(p.sharedDeviceWeight).toMatchObject({ type: "number", minimum: 0, maximum: 1 });
  });
  it("asks for confirmation, then saves the rules with the weight", async () => {
    const f = ok();
    const args = { priority: ["account_id"], sharedDeviceWeight: 0.25 };
    const first = await call("set_identity_rules", args, f);
    expect(JSON.parse(first.result.content[0].text)).toMatchObject({ confirmationRequired: true });
    expect(f).not.toHaveBeenCalled();
    await confirmed("set_identity_rules", args, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/identity/rules");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      priority: ["account_id"],
      limits: {},
      sharedDeviceWeight: 0.25,
    });
  });
  it("leaves the weight out when it is not given, so the active value stays", async () => {
    const f = ok();
    await confirmed("set_identity_rules", { priority: [] }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ priority: [], limits: {} });
  });
});

describe("update_property guestRetentionDays (PF-21)", () => {
  it("is listed as 1..395 or null and sent in the body", async () => {
    const t = TOOLS.find((x) => x.name === "update_property");
    const p = (t?.inputSchema as { properties: Record<string, unknown> })?.properties;
    expect(p.guestRetentionDays).toMatchObject({
      type: ["integer", "null"],
      minimum: 1,
      maximum: 395,
    });
    const f = ok();
    const id = "00000000-0000-4000-8000-000000000002";
    await call("update_property", { propertyId: id, guestRetentionDays: 90 }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain(`/api/v1/properties/${id}`);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ guestRetentionDays: 90 });
  });
});
