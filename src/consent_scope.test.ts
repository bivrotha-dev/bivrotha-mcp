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

describe("consent scope and state tools (CS-13, CS-16)", () => {
  it("set_consent_settings sends defaultScope for the org", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("set_consent_settings", { defaultScope: "org" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/consent/settings");
    expect(JSON.parse(String(init?.body))).toEqual({ orgId: "o", defaultScope: "org" });
  });
  it("consent_status passes the property and the region", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call("consent_status", { subject: "u1", propertyId: "p1", region: "US" }, f);
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toContain("/api/v1/agents/consent?");
    expect(url).toContain("propertyId=p1");
    expect(url).toContain("region=US");
    await call("consent_status", { subject: "u1" }, f);
    expect(String(f.mock.calls[1]?.[0])).not.toContain("region=");
  });
});
