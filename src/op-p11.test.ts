// The estimate tool of OP-49 and what billing_summary now says (OP-41, OP-51).
import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";
import { TOOLS } from "./tools/index.generated.ts";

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

describe("estimate_cost", () => {
  it("posts only the volumes it was given to POST /billing/estimate", async () => {
    const f = ok({ plans: [], cheapest: "growth" });
    const r = await call("estimate_cost", { events: 8_000_000, lookups: 500_000 }, f);
    expect(r.isError).toBe(false);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe("/api/v1/billing/estimate");
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      events: 8_000_000,
      lookups: 500_000,
    });
    expect(JSON.parse(r.text)).toMatchObject({ cheapest: "growth" });
  });

  it("is a read: it changes nothing", () => {
    const t = TOOLS.find((x) => x.name === "estimate_cost");
    expect(t?.access).toBe("read");
    expect(t?.op).toBe("POST /billing/estimate");
  });

  it("billing_summary names the grace, the packs and the trial", () => {
    const d = TOOLS.find((x) => x.name === "billing_summary")?.description ?? "";
    for (const k of ["paymentStatus", "graceUntil", "addons", "trial"]) expect(d).toContain(k);
  });
});
