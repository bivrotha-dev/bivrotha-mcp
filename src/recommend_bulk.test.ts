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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const sent = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return {
    url: String(url),
    method: init?.method ?? "GET",
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};
const ID = "7f1c2a4e-3b5d-4e6f-8a9b-0c1d2e3f4a5b";

describe("recommend bulk tools", () => {
  it("create posts the request with the audience or the subjects", async () => {
    const f = ok({ id: ID, status: "queued", total: 2 });
    await rpc(
      "recommend_bulk_create",
      {
        request: { slot: "digest", limit: 5, purpose: "marketing" },
        subjects: ["a1", "a2"],
        skipNonPersonal: true,
      },
      f,
    );
    expect(sent(f)).toEqual({
      url: "http://a/api/v1/recommend/bulk?orgId=o&org=o",
      method: "POST",
      body: {
        request: { slot: "digest", limit: 5, purpose: "marketing" },
        subjects: ["a1", "a2"],
        skipNonPersonal: true,
      },
    });
  });

  it("create needs a request and exactly one of audienceId and subjects", async () => {
    const f = ok();
    const request = { slot: "digest" };
    expect(JSON.stringify(await rpc("recommend_bulk_create", { subjects: ["a"] }, f))).toContain(
      "request",
    );
    expect(JSON.stringify(await rpc("recommend_bulk_create", { request }, f))).toContain(
      "exactly one",
    );
    expect(
      JSON.stringify(
        await rpc("recommend_bulk_create", { request, subjects: ["a"], audienceId: ID }, f),
      ),
    ).toContain("exactly one");
    expect(f).not.toHaveBeenCalled();
  });

  it("status reads one run or the latest", async () => {
    const f = ok({ id: ID, status: "done" });
    await rpc("recommend_bulk_status", { runId: ID }, f);
    await rpc("recommend_bulk_status", {}, f);
    expect(sent(f, 0).url).toBe(`http://a/api/v1/recommend/bulk/${ID}?orgId=o&org=o`);
    expect(sent(f, 1).url).toBe("http://a/api/v1/recommend/bulk?orgId=o&org=o");
  });
});
