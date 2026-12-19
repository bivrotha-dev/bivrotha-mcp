import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const rpc = async (args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "sdk_status", arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", ...c, fetch: f },
    )) ?? "null",
  );
const BODY = {
  checkedAt: "2026-12-19T10:00:00.000Z",
  sdks: [
    { id: "py", published: true, publishedVersion: "0.4.2" },
    { id: "ruby", published: false, publishedVersion: null },
    { id: "rust", published: true, publishedVersion: "0.4.1" },
  ],
};
const ok = () => vi.fn<typeof fetch>(async () => Response.json(BODY));
const ids = (res: { result: { content: { text: string }[] } }) =>
  (JSON.parse(res.result.content[0]?.text ?? "{}") as { sdks: { id: string }[] }).sdks.map(
    (s) => s.id,
  );

describe("sdk_status tool", () => {
  it("reads the public list without a token", async () => {
    const f = ok();
    const res = await rpc({}, f);
    expect(res.error).toBeUndefined();
    expect(res.result.isError).toBeFalsy();
    expect(ids(res)).toEqual(["py", "ruby", "rust"]);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/sdks");
    expect(init?.headers).toBeUndefined();
  });

  it("filters by id and by published", async () => {
    expect(ids(await rpc({ id: "ruby" }, ok()))).toEqual(["ruby"]);
    expect(ids(await rpc({ published: true }, ok()))).toEqual(["py", "rust"]);
    expect(ids(await rpc({ published: false }, ok()))).toEqual(["ruby"]);
  });

  it("is a read tool, so a read-only server lists it", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const listed = JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } };
    expect(listed.result.tools.map((t) => t.name)).toContain("sdk_status");
  });
});
