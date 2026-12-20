import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

// EV-110: seed_sandbox starts the sample-traffic job; clear_sandbox removes it and asks first.
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };
const P = "0197e0a0-5a11-7c3e-9d2f-3b6a4c8e1f21";
const call = async (name: string, args: Record<string, unknown>, cfg: Config = base) => {
  const seen: { url: string; init: RequestInit }[] = [];
  const f = vi.fn<typeof fetch>(async (u, init) => {
    seen.push({ url: String(u), init: init ?? {} });
    return Response.json({ jobId: "j1", status: "queued" });
  });
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...cfg, fetch: f },
  );
  return { seen, out: JSON.parse(out ?? "null") };
};

describe("seed_sandbox, clear_sandbox (EV-110)", () => {
  it("seed posts the property and only the options it is given", async () => {
    const { seen } = await call("seed_sandbox", {
      propertyId: P,
      scenario: "subscription",
      subjects: 50,
      days: 7,
    });
    const r = seen[0];
    expect(new URL(r?.url ?? "").pathname).toBe("/api/v1/sandbox/seed");
    expect(new URL(r?.url ?? "").searchParams.get("orgId")).toBe("o1");
    expect(r?.init.method).toBe("POST");
    expect(JSON.parse(String(r?.init.body))).toEqual({
      propertyId: P,
      scenario: "subscription",
      subjects: 50,
      days: 7,
    });
  });

  it("seed needs a property", async () => {
    const { out } = await call("seed_sandbox", {});
    expect(JSON.stringify(out)).toContain("propertyId is required");
  });

  it("clear asks for the user's confirmation before it deletes anything", async () => {
    const { seen, out } = await call("clear_sandbox", { propertyId: P });
    expect(seen).toHaveLength(0);
    expect(JSON.stringify(out)).toContain("confirmationToken");
  });

  it("a read-only server lists neither tool", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { ...base, readOnly: true },
    );
    const tools = JSON.parse(out ?? "null").result.tools as { name: string }[];
    const names = tools.map((t) => t.name);
    expect(names).not.toContain("seed_sandbox");
    expect(names).not.toContain("clear_sandbox");
  });
});
