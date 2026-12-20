import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const J = "11111111-1111-4111-8111-111111111111";
const E = "22222222-2222-4222-8222-222222222222";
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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const urlOf = (f: ReturnType<typeof ok>) => new URL(String(f.mock.calls[0]?.[0]));
const sent = (f: ReturnType<typeof ok>) =>
  JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit | undefined)?.body));

describe("audience membership check and export tools (AJ-19, AJ-28)", () => {
  it("check_audience_members posts the subjects to members:check", async () => {
    const f = ok({ audienceId: J, checked: 2, members: [], denied: 0 });
    await call("check_audience_members", { audienceId: J, subjects: ["u1", "u2"] }, f);
    expect(urlOf(f).pathname).toBe(`/api/v1/audiences/${J}/members:check`);
    expect(sent(f)).toEqual({ subjects: ["u1", "u2"] });
  });

  it("export_audience starts an export with the columns, or reads one by id", async () => {
    const f = ok({ id: E, status: "pending" });
    const columns = ["subject", "trait.plan"];
    await call("export_audience", { audienceId: J, columns, format: "csv" }, f);
    expect(urlOf(f).pathname).toBe(`/api/v1/audiences/${J}/exports`);
    expect(sent(f)).toEqual({ columns: ["subject", "trait.plan"], format: "csv" });
    const g = ok({ id: E, status: "running" });
    await call("export_audience", { audienceId: J, exportId: E }, g);
    expect(urlOf(g).pathname).toBe(`/api/v1/audiences/${J}/exports/${E}`);
    expect((g.mock.calls[0]?.[1] as RequestInit | undefined)?.method ?? "GET").toBe("GET");
  });
});
