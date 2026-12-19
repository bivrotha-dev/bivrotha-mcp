import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const call = async (
  name: string,
  args: Record<string, unknown>,
  f: typeof fetch,
  c: Partial<Config> = {},
) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "bvpat_t", orgId: "o1", ...c, fetch: f },
    )) ?? "null",
  );

describe("limit increase tools (OP-59)", () => {
  it("request_limit_increase posts the request for the org", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ id: "r1", status: "open" }, { status: 202 }),
    );
    const res = await call(
      "request_limit_increase",
      { scope: "mgmt", requested: 2000, reason: "batch" },
      f,
    );
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/limits/increase-requests?");
    expect(String(url)).toContain("orgId=o1");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      orgId: "o1",
      scope: "mgmt",
      requested: 2000,
      reason: "batch",
    });
  });

  it("list_limit_increase_requests reads them", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json([{ id: "r1", status: "open" }]));
    const res = await call("list_limit_increase_requests", {}, f);
    expect(JSON.stringify(res.result)).toContain("r1");
    expect(String(f.mock.calls[0]?.[0])).toContain("/limits/increase-requests?");
  });

  it("get_limits with orgId adds the org's effective limits and resources", async () => {
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).startsWith("http://e")
        ? Response.json({ rateLimits: { algorithm: "token_bucket" } })
        : Response.json({
            effective: { plan: "free" },
            resources: [{ kind: "properties_prod", limit: 1, used: 1 }],
          }),
    );
    const res = await call("get_limits", { orgId: "o1" }, f);
    const text = JSON.stringify(res.result);
    expect(text).toContain("token_bucket");
    expect(text).toContain("properties_prod");
  });

  it("write tool is hidden from a read-only server, the list tool is not", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = (
      JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }
    ).result.tools.map((t) => t.name);
    expect(names).toContain("list_limit_increase_requests");
    expect(names).not.toContain("request_limit_increase");
  });
});
