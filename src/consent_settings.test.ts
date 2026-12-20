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

describe("set_consent_settings (CS-30, CS-37)", () => {
  it("sends the two per-property options and leaves out what is not given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call(
      "set_consent_settings",
      { propertyId: "p1", cmpWithdrawal: "erase", onRevoke: "strip_purpose" },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/consent/settings");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      orgId: "o",
      propertyId: "p1",
      cmpWithdrawal: "erase",
      onRevoke: "strip_purpose",
    });
    await call("set_consent_settings", { propertyId: "p1", onRevoke: "keep" }, f);
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body))).toEqual({
      orgId: "o",
      propertyId: "p1",
      onRevoke: "keep",
    });
  });

  it("sends the signal lists of each row and the acknowledgement of a US row (CS-6)", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const regions = [{ region: "DE", mode: "opt_in", dntRemoves: ["analytics"] }];
    await call("set_consent_settings", { regions, acknowledge: ["gpc_below_required"] }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      orgId: "o",
      regions,
      acknowledge: ["gpc_below_required"],
    });
    await call(
      "patch_consent_settings",
      { upsert: regions, acknowledge: ["gpc_below_required"] },
      f,
    );
    const patch = f.mock.calls[1]?.[1];
    expect(patch?.method).toBe("PATCH");
    expect(JSON.parse(String(patch?.body))).toEqual({
      orgId: "o",
      upsert: regions,
      acknowledge: ["gpc_below_required"],
    });
  });
});
