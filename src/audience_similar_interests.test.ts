import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "audience_similar_interests", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );

describe("audience_similar_interests (RC-15)", () => {
  it("posts the options to the similar-interests route", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ method: "interest_affinity" }));
    const r = await call({ audienceId: "a/1", minCosine: 0.9, top: 5, network: true }, f);
    expect(r.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/audiences/a%2F1/similar-interests?orgId=o&org=o");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ minCosine: 0.9, top: 5, network: true });
  });
  it("sends only what was given, so the API defaults apply", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await call({ audienceId: "a1" }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({});
  });
  it("needs an audience id", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const r = await call({}, f);
    expect(r.result.isError).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
});
