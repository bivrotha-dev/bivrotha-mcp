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
const ID = "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f";

describe("pull source tools", () => {
  it("create_pull_source needs the user's confirmation, then posts the source", async () => {
    const f = ok({ id: ID });
    const args = {
      propertyId: ID,
      kind: "vendor_api",
      connector: "acme",
      name: "s",
      scheduleMinutes: 60,
      secret: "rk_live_x",
    };
    const first = await rpc("create_pull_source", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(first.result.content[0].text);
    expect(held.confirmationRequired).toBe(true);
    await rpc("create_pull_source", { ...args, confirmationToken: held.confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/sources/pulls?orgId=o&org=o");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual(args);
  });

  it("list, run and runs call the pull routes", async () => {
    const f = ok({ items: [] });
    await rpc("list_pull_sources", {}, f);
    await rpc("run_pull_source", { id: ID }, f);
    await rpc("list_pull_runs", { id: ID, limit: 5 }, f);
    expect(
      f.mock.calls.map(([u, i]) => [String(u), (i as RequestInit | undefined)?.method]),
    ).toEqual([
      ["http://a/api/v1/sources/pulls?orgId=o&org=o", undefined],
      [`http://a/api/v1/sources/pulls/${ID}/run?orgId=o&org=o`, "POST"],
      [`http://a/api/v1/sources/pulls/${ID}/runs?orgId=o&org=o&limit=5`, undefined],
    ]);
    const missing = await rpc("run_pull_source", {}, f);
    expect(missing.result?.isError ?? missing.error).toBeTruthy();
  });
});
