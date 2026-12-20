// The spend cap tools of OP-38: get_billing_limits and set_billing_limits.
import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };
const call = async (name: string, args: unknown, f: typeof fetch) => {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  const out = JSON.parse((await handleLine(line, { ...base, fetch: f })) ?? "null");
  return { isError: out.result.isError === true, text: String(out.result.content[0].text) };
};
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const org = "4e2d1c0b-9a8f-4e7d-b6c5-a4b3c2d1e0f9";
const key = "6b8f2c1e-0d3a-4f57-9a1e-2c5d7e9f1a30";

describe("billing limit tools", () => {
  it("get_billing_limits reads GET /billing/limits", async () => {
    const f = ok({ monthlySpendCapUsd: 50, onCap: "alert", lookupBudgets: [] });
    const r = await call("get_billing_limits", { orgId: org }, f);
    expect(r.isError).toBe(false);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/billing/limits");
    expect(u.searchParams.get("orgId")).toBe(org);
    expect(f.mock.calls[0]?.[1]?.method ?? "GET").toBe("GET");
  });

  it("set_billing_limits with onCap alert sends the PUT as it is", async () => {
    const f = ok({ monthlySpendCapUsd: 0, onCap: "alert" });
    const r = await call(
      "set_billing_limits",
      { orgId: org, monthlySpendCapUsd: 0, onCap: "alert" },
      f,
    );
    expect(r.isError).toBe(false);
    expect(f.mock.calls[0]?.[1]?.method).toBe("PUT");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      monthlySpendCapUsd: 0,
      onCap: "alert",
    });
  });

  it("set_billing_limits asks first when the cap refuses lookups or the budgets change", async () => {
    // a dry run is sent only to an API that says it honours one (DX-86) and answers Preference-Applied
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).includes("/agents/me")
        ? Response.json({ capabilities: { dryRun: true } })
        : Response.json({}, { headers: { "preference-applied": "dry-run" } }),
    );
    const args = {
      orgId: org,
      monthlySpendCapUsd: 50,
      onCap: "block_reads",
      lookupBudgets: [{ scope: "key", id: key, monthlyLookupBudget: 100 }],
    };
    const real = await call("set_billing_limits", args, f);
    expect(real.text).toContain("confirmationRequired");
    expect(real.text).toContain("cap overage at $50 a month; at the cap: block_reads");
    expect(f).not.toHaveBeenCalled();
    await call("set_billing_limits", { ...args, dryRun: true }, f);
    const put = f.mock.calls.find(([u]) => String(u).includes("/billing/limits"));
    expect(new URL(String(put?.[0])).pathname).toBe("/api/v1/billing/limits");
    expect(JSON.parse(String(put?.[1]?.body))).toMatchObject({
      monthlySpendCapUsd: 50,
      onCap: "block_reads",
      lookupBudgets: [{ scope: "key", id: key, monthlyLookupBudget: 100 }],
    });
  });
});
