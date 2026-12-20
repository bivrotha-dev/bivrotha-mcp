import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const ORG = "0198f2a0-0000-7000-8000-0000000000aa";
const PROP = "0198f2a0-0000-7000-8000-000000000001";
const call = async (name: string, args: object, f: typeof fetch, c: Partial<Config> = {}) =>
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

describe("test profile tools (PF-123)", () => {
  it("put stores the subject and profile on the property", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ written: 1, subjects: ["account:u1"] }),
    );
    const res = await call(
      "put_profile_fixture",
      { orgId: ORG, property: PROP, subject: "account:u1", profile: { preset: "buyer" } },
      f,
    );
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.pathname).toBe("/api/v1/profiles/fixtures");
    expect(u.searchParams.get("property")).toBe(PROP);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      subject: "account:u1",
      profile: { preset: "buyer" },
    });
  });

  it("delete takes one subject or all, not both and not neither", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ deleted: 1 }));
    expect(
      (await call("delete_profile_fixture", { orgId: ORG, property: PROP, all: true }, f)).result
        .isError,
    ).toBeFalsy();
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("all")).toBe("1");
    const bad = await call(
      "delete_profile_fixture",
      { orgId: ORG, property: PROP, subject: "u1", all: true },
      f,
    );
    expect(bad.result.isError).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
