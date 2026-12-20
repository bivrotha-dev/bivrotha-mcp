import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );
const ok = (body: unknown) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("export_profiles (PF-110)", () => {
  it("reads one page with the walk's filters and returns the cursor", async () => {
    const f = ok({ profiles: [], next: "x1ab", asOf: "2026-12-19T10:00:00.000Z" });
    const out = await call(
      "export_profiles",
      {
        updatedAfter: "2026-12-01T00:00:00Z",
        audience: "0190a3c4-2222-7000-8000-000000000002",
        cursor: "x1aa",
        limit: 50,
        include: ["traits", "interests"],
        source: "first_party",
      },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/profiles/export");
    expect(f.mock.calls[0]?.[1]?.method ?? "GET").toBe("GET");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      org: "o",
      updatedAfter: "2026-12-01T00:00:00Z",
      audience: "0190a3c4-2222-7000-8000-000000000002",
      cursor: "x1aa",
      limit: "50",
      include: "traits,interests",
      source: "first_party",
    });
    expect(JSON.stringify(out)).toContain("x1ab");
  });
});

describe("list_export_contracts (PF-111)", () => {
  it("reads the contracts, one dataset when asked", async () => {
    const f = ok({ datasets: {} });
    await call("list_export_contracts", { dataset: "profiles" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/warehouse/exports/contracts");
    expect(u.searchParams.get("dataset")).toBe("profiles");
  });
});

describe("lookup_profile class filter (PF-Q12)", () => {
  it("sends the classes", async () => {
    const f = ok({ known: false });
    await call("lookup_profile", { subject: "u1", class: ["A", "B"] }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("class")).toBe("A,B");
  });
});
