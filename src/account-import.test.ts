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

describe("account import tools", () => {
  it("create_account_import needs the user's confirmation, then posts the request", async () => {
    const f = ok({ id: ID, status: "queued" });
    const args = { connectionId: ID, prefix: "bk/e1", mode: { scope: "config" } };
    const first = await rpc("create_account_import", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(first.result.content[0].text);
    expect(held.confirmationRequired).toBe(true);
    await rpc("create_account_import", { ...args, confirmationToken: held.confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/account/imports?orgId=o&org=o");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual(args);
  });

  it("get, list and cancel call the import routes", async () => {
    const f = ok({ items: [] });
    await rpc("get_account_import", { id: ID }, f);
    await rpc("list_account_imports", { limit: 5 }, f);
    await rpc("cancel_account_import", { id: ID }, f);
    expect(
      f.mock.calls.map(([u, i]) => [String(u), (i as RequestInit | undefined)?.method]),
    ).toEqual([
      [`http://a/api/v1/account/imports/${ID}?orgId=o&org=o`, undefined],
      ["http://a/api/v1/account/imports?orgId=o&org=o&limit=5", undefined],
      [`http://a/api/v1/account/imports/${ID}?orgId=o&org=o`, "DELETE"],
    ]);
    const missing = await rpc("get_account_import", {}, f);
    expect(missing.result?.isError ?? missing.error).toBeTruthy();
  });
});
