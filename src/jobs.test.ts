import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (name: string, args: unknown, f: typeof fetch) =>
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

describe("job tools", () => {
  it("list_jobs passes kind and status to GET /jobs", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ items: [], nextCursor: null }));
    const r = await rpc("list_jobs", { kind: "events.import", status: "running,queued" }, f);
    expect(r.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/jobs");
    expect([u.searchParams.get("orgId"), u.searchParams.get("kind")]).toEqual([
      "o",
      "events.import",
    ]);
    expect(u.searchParams.get("status")).toBe("running,queued");
  });

  it("get_job reads one job and needs its id", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "j1", status: "succeeded" }));
    const id = "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f";
    const r = await rpc("get_job", { id }, f);
    expect(r.result.isError).toBeFalsy();
    expect(String(f.mock.calls[0]?.[0])).toBe(`http://a/api/v1/jobs/${id}?orgId=o&org=o`);
    const missing = await rpc("get_job", {}, f);
    expect(missing.result?.isError ?? missing.error).toBeTruthy();
  });
});
