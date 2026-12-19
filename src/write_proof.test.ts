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
        params: { name: "set_property_write_proof", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ ok: true }));

describe("set_property_write_proof (EV-23, EV-109)", () => {
  it("monitor and the pixel setting are sent with PATCH and nothing else", async () => {
    const f = ok();
    await call({ propertyId: P, writeProof: "monitor", pixelWithoutOrigin: true }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain(`http://a/api/v1/properties/${P}?`);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({
      writeProof: "monitor",
      pixelWithoutOrigin: true,
    });
  });

  it("visitor_token asks the user first", async () => {
    const f = ok();
    const r = await call({ propertyId: P, writeProof: "visitor_token" }, f);
    expect(f).not.toHaveBeenCalled();
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ confirmationRequired: true });
  });
});
