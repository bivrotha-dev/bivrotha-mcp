import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const call = async (name: string, args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", ...c, fetch: f },
    )) ?? "null",
  );

describe("status tools", () => {
  it("status_maintenance sends the range", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ maintenance: [] }));
    const res = await call("status_maintenance", { from: "2027-01-01T00:00:00Z" }, f);
    expect(res.result.isError).toBeFalsy();
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/status/maintenance?from=2027-01-01T00%3A00%3A00Z",
    );
  });

  it("status_incident_impact asks about the org", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ affected: false }));
    const res = await call("status_incident_impact", { id: "i1", orgId: "o1" }, f);
    expect(res.result.isError).toBeFalsy();
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toMatch(/^http:\/\/a\/api\/v1\/status\/incidents\/i1\/impact\?/);
    expect(url).toContain("orgId=o1");
  });
});
