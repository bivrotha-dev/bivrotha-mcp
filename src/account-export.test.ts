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

describe("account export tools", () => {
  it("account_export_schema reads the schema with scope and tables", async () => {
    const f = ok({ tables: [] });
    const r = await rpc("account_export_schema", { scope: "config", tables: "properties" }, f);
    expect(r.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/account/export/schema");
    expect([u.searchParams.get("scope"), u.searchParams.get("tables")]).toEqual([
      "config",
      "properties",
    ]);
  });

  it("list_account_exports and get_account_export read the routes", async () => {
    const f = ok({ items: [] });
    await rpc("list_account_exports", { limit: 5 }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/account/exports?orgId=o&org=o&limit=5",
    );
    await rpc("get_account_export", { id: ID }, f);
    expect(String(f.mock.calls[1]?.[0])).toBe(
      `http://a/api/v1/account/exports/${ID}?orgId=o&org=o`,
    );
    const missing = await rpc("get_account_export", {}, f);
    expect(missing.result?.isError ?? missing.error).toBeTruthy();
  });

  it("create_account_export needs the user's confirmation, then posts the request", async () => {
    const f = ok({ id: ID, status: "queued" });
    const args = { scope: "data", since: "2026-12-01T00:00:00Z" };
    const first = await rpc("create_account_export", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(first.result.content[0].text);
    expect(held.confirmationRequired).toBe(true);
    await rpc("create_account_export", { ...args, confirmationToken: held.confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/account/exports?orgId=o&org=o");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual(args);
  });

  it("cancel_account_export deletes the export", async () => {
    const f = ok({ id: ID, status: "cancelled" });
    await rpc("cancel_account_export", { id: ID }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/account/exports/${ID}?orgId=o&org=o`);
    expect((init as RequestInit).method).toBe("DELETE");
  });
});
