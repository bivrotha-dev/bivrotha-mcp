import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const rpc = async (args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "changelog", arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const BODY = { version: "2026-12-18", entries: [{ date: "2026-12-17", breaking: true }] };
const ok = () => vi.fn<typeof fetch>(async () => Response.json(BODY));

describe("changelog tool", () => {
  it("reads the public changelog without a token", async () => {
    const f = ok();
    const res = await rpc({}, f);
    expect(res.error).toBeUndefined();
    expect(res.result.isError).toBeFalsy();
    expect(JSON.stringify(res.result)).toContain("2026-12-17");
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/changelog");
    expect(init?.headers).toBeUndefined();
  });

  it("sends breaking, since, area and package as the API filters", async () => {
    const f = ok();
    await rpc({ breaking: true, since: "2026-12-01", area: "sdk", package: "@bivrotha/sdk" }, f);
    const query = "breaking=true&since=2026-12-01&area=sdk&package=%40bivrotha%2Fsdk";
    expect(String(f.mock.calls[0]?.[0])).toBe(`http://a/api/v1/changelog?${query}`);
    await rpc({ breaking: false }, f);
    expect(String(f.mock.calls[1]?.[0])).toBe("http://a/api/v1/changelog");
  });

  it("sends kind and released as the API filters", async () => {
    const f = ok();
    await rpc({ since: "2026-12-18T09:00:00Z", kind: "pricing,limits", released: false }, f);
    const query = "released=false&since=2026-12-18T09%3A00%3A00Z&kind=pricing%2Climits";
    expect(String(f.mock.calls[0]?.[0])).toBe(`http://a/api/v1/changelog?${query}`);
  });

  it("is a read tool, so a read-only server lists it", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const listed = JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } };
    expect(listed.result.tools.map((t) => t.name)).toContain("changelog");
  });
});
