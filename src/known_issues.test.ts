import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, VERSION } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };
const call = async (name: string, args: unknown, f: typeof fetch, extra: Partial<Config> = {}) => {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  const r = JSON.parse((await handleLine(line, { ...base, ...extra, fetch: f })) ?? "null");
  return JSON.parse(r.result.content[0].text);
};

const L1 = { id: "L1", title: "Only us is live", area: "regions", workaround: "Use the US edge." };
const L3 = { id: "L3", title: "Slots", area: "edge", workaround: "Send candidateIds." };

describe("known issues (DX-102)", () => {
  it("known_issues reads the public list with its filters and no token", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ updatedAt: "2026-12-19", issues: [L1] }),
    );
    const out = await call(
      "known_issues",
      { area: "regions", package: "@bivrotha/node", version: "0.4.0" },
      f,
      { token: undefined },
    );
    expect(out).toEqual({ updatedAt: "2026-12-19", issues: [L1] });
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(
      "http://a/api/v1/known-issues?status=open&area=regions&package=%40bivrotha%2Fnode&version=0.4.0",
    );
    expect(JSON.stringify(init?.headers ?? {})).not.toContain("authorization");
  });

  it("is a read tool, listed in read-only mode", async () => {
    const line = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
    const r = JSON.parse((await handleLine(line, { ...base, readOnly: true })) ?? "null");
    expect(r.result.tools.map((t: { name: string }) => t.name)).toContain("known_issues");
  });

  it("doctor adds the issues of this version and of the failed checks' area", async () => {
    const urls: string[] = [];
    const f = vi.fn<typeof fetch>(async (input) => {
      const u = String(input);
      urls.push(u);
      if (!u.includes("/known-issues?")) return new Response("", { status: 401 });
      return Response.json({ issues: u.includes("area=management") ? [L3, L1] : [L1] });
    });
    const out = await call("doctor", { roundTrip: false }, f);
    expect(out.ok).toBe(false);
    expect(out.knownIssues.map((i: { id: string }) => i.id).sort()).toEqual(["L1", "L3"]);
    const asked = urls.filter((u) => u.includes("/known-issues?")).sort();
    expect(asked).toEqual([
      "http://a/api/v1/known-issues?status=open&area=management",
      `http://a/api/v1/known-issues?status=open&package=%40bivrotha%2Fmcp&version=${VERSION}`,
    ]);
  });

  it("doctor still answers when the list cannot be read", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("", { status: 401 }));
    const out = await call("doctor", { roundTrip: false }, f);
    expect(out.checks[0]).toMatchObject({ name: "token", status: "fail" });
    expect(out.knownIssues).toBeNull();
    expect(out.knownIssuesError).toContain("401");
  });
});
