import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

const rpc = async (name: string, args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const ORG = "0193f0c2-7c1a-7d4e-9a51-3f2b8f0d1e22";

describe("support tools", () => {
  it("get_support_info needs no token", async () => {
    const f = ok({ email: "support@bivrotha.com" });
    const res = await rpc("get_support_info", {}, f);
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/support");
    expect(init?.headers).toBeUndefined();
  });

  it("get_support_info asks for the org's terms when it has a token and an org", async () => {
    const f = ok();
    await rpc("get_support_info", { orgId: ORG }, f, { token: "t" });
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/support?orgId=${ORG}`);
    expect(init?.headers).toEqual({ authorization: "Bearer t" });
  });

  it("report_problem posts the ticket without orgId in the body", async () => {
    const f = ok({ id: "SUP-1" });
    const args = {
      orgId: ORG,
      subject: "Lookups fail",
      description: "503 since 14:05",
      severity: "S2",
      requestIds: ["req_1"],
    };
    const res = await rpc("report_problem", args, f, { token: "t" });
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/support/tickets?orgId=${ORG}&org=${ORG}`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      subject: "Lookups fail",
      description: "503 since 14:05",
      severity: "S2",
      requestIds: ["req_1"],
    });
  });

  it("list_support_tickets sends the limit", async () => {
    const f = ok([]);
    await rpc("list_support_tickets", { orgId: ORG, limit: 5 }, f, { token: "t" });
    expect(String(f.mock.calls[0]?.[0])).toBe(
      `http://a/api/v1/support/tickets?orgId=${ORG}&org=${ORG}&limit=5`,
    );
  });

  it("lists the read tools on a read-only server and hides report_problem", () => {
    const by = (n: string) => TOOLS.find((t) => t.name === n);
    expect(by("get_support_info")?.access).toBe("read");
    expect(by("list_support_tickets")?.access).toBe("read");
    expect(by("report_problem")?.access).toBe("write");
  });
});
