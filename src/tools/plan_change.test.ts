import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const call = async (name: string, args: Record<string, unknown>, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1", fetch: f } as Config,
    )) ?? "null",
  );

describe("plan tools (OP-40)", () => {
  it("billing_entitlements reads /billing/entitlements", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ plan: "growth", entitlements: [] }));
    const res = await call("billing_entitlements", {}, f);
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/billing/entitlements?");
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("preview_plan_change posts the plan with dryRun=1, so nothing changes", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ dryRun: true, status: 200 }));
    const res = await call("preview_plan_change", { plan: "free" }, f);
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/billing?");
    expect(String(url)).toContain("dryRun=1");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ plan: "free" });
  });

  it("preview_plan_change needs a plan", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const res = await call("preview_plan_change", {}, f);
    expect(res.result?.isError ?? Boolean(res.error)).toBeTruthy();
  });
});
