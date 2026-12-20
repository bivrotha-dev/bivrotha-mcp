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

describe("identity merges tools (EV-84)", () => {
  it("list_identity_merges sends the filters as the query", async () => {
    const f = ok({ merges: [], nextCursor: null });
    await rpc(
      "list_identity_merges",
      { from: "2026-12-01", to: "2026-12-02", method: "account_id", reverted: "all", limit: 5 },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/identity/merges");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      orgId: "o",
      org: "o",
      from: "2026-12-01",
      to: "2026-12-02",
      method: "account_id",
      reverted: "all",
      limit: "5",
    });
  });

  it("unmerge_identities is a dry run by default and runs at once", async () => {
    const f = ok({ dryRun: true, matched: 3, reversed: 0 });
    await rpc(
      "unmerge_identities",
      { from: "2026-12-01", to: "2026-12-02", method: "account_id" },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/identity/unmerge");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      filter: { from: "2026-12-01", to: "2026-12-02", method: "account_id" },
      dryRun: true,
    });
  });

  it("unmerge_identities with dryRun false waits for the user's confirmation", async () => {
    const f = ok({ dryRun: false, matched: 3, reversed: 3 });
    const args = { from: "2026-12-01", to: "2026-12-02", dryRun: false };
    const first = await rpc("unmerge_identities", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(first.result.content[0].text);
    expect(held.confirmationRequired).toBe(true);
    await rpc("unmerge_identities", { ...args, confirmationToken: held.confirmationToken }, f);
    const body = JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit)?.body));
    expect(body).toEqual({ filter: { from: "2026-12-01", to: "2026-12-02" }, dryRun: false });
  });

  it("unmerge_identities needs both ends of the window", async () => {
    const f = ok();
    const r = await rpc("unmerge_identities", { from: "2026-12-01" }, f);
    expect(r.result?.isError ?? r.error).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });
});
