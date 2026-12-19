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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ creditPercent: 0 }));

describe("SLA and probe tools", () => {
  it("get_sla reads the month named by period", async () => {
    const f = ok();
    await call("get_sla", { period: "2027-01" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/billing/sla?");
    expect(String(url)).toContain("period=2027-01");
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("claim_sla needs a confirmation token, then posts the period", async () => {
    const f = ok();
    const args = { period: "2027-01" };
    const first = await call("claim_sla", { ...args, confirm: true }, f);
    expect(f).not.toHaveBeenCalled(); // a bare confirm confirms nothing
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call("claim_sla", { ...args, confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/billing/sla/claims?");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ period: "2027-01" });
  });

  it("get_probe_windows and get_slo_history read the public status routes", async () => {
    const f = ok();
    await call("get_probe_windows", { component: "lookup", bucket: "1h" }, f);
    await call("get_slo_history", { id: "lookup_availability", months: 6 }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/status/probes?component=lookup&bucket=1h",
    );
    expect(String(f.mock.calls[1]?.[0])).toBe(
      "http://a/api/v1/status/slos/lookup_availability/history?months=6",
    );
  });
});
