import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { ...base, ...extra, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ stores: [] }));
/** Calls the tool the way an agent must: ask, then repeat with the token the server issued. */
const confirmed = async (args: object, f: typeof fetch) => {
  const first = await call("retention_stores_set", args, f);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call("retention_stores_set", { ...args, confirmationToken }, f);
};

describe("retention store tools (CS-52)", () => {
  it("retention_stores_get reads the stores, also in read-only mode", async () => {
    const f = ok();
    await call("retention_stores_get", {}, f, { readOnly: true });
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/retention/stores?orgId=o&org=o");
    expect(f.mock.calls[0]?.[1]?.method ?? "GET").toBe("GET");
  });

  it("retention_stores_set asks for confirmation, then puts the days", async () => {
    const f = ok();
    const first = await call("retention_stores_set", { store: "delivery_logs", days: 14 }, f);
    expect(JSON.parse(first.result.content[0].text)).toMatchObject({ confirmationRequired: true });
    expect(f).not.toHaveBeenCalled();
    await confirmed({ store: "delivery_logs", days: 14 }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/retention/stores");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      orgId: "o",
      store: "delivery_logs",
      days: 14,
    });
  });

  it("days null goes back to the default, and is not listed in read-only mode", async () => {
    const f = ok();
    await confirmed({ store: "traits", days: null }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      orgId: "o",
      store: "traits",
      days: null,
    });
    const ro = ok();
    const r = await call("retention_stores_set", { store: "traits", days: 30 }, ro, {
      readOnly: true,
    });
    expect(ro).not.toHaveBeenCalled();
    expect(r.result?.isError ?? r.error).toBeTruthy();
  });
});
