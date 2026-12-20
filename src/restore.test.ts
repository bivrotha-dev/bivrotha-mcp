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
const DEL = "0192f0a0-0000-7000-8000-0000000000d1";
const ENTRY = "5a6c1f3e-7b2a-4c4d-9e1f-2a3b4c5d6e7f";

describe("restore tools", () => {
  it("events_restore needs confirmation unless it is a dry run", async () => {
    const f = ok({ restored: 3 });
    const first = await rpc("events_restore", { deletionId: DEL }, f);
    const held = JSON.parse(first.result.content[0].text);
    expect(f).not.toHaveBeenCalled();
    expect(held.confirmationRequired).toBe(true);
    await rpc("events_restore", { deletionId: DEL, confirmationToken: held.confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/events/restore?orgId=o&org=o");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ deletionId: DEL });
  });

  it("events_restore with dryRun counts without asking", async () => {
    const f = ok({ restored: 3 });
    await rpc("events_restore", { deletionId: DEL, dryRun: true }, f);
    expect(JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit)?.body))).toEqual({
      deletionId: DEL,
      dryRun: true,
    });
  });

  it("list_event_deletions and trash_list call the read routes", async () => {
    const f = ok({ items: [] });
    await rpc("list_event_deletions", { limit: 5 }, f);
    await rpc("trash_list", { kind: "audiences" }, f);
    await rpc("trash_list", { id: ENTRY }, f);
    expect(f.mock.calls.map(([u]) => String(u))).toEqual([
      "http://a/api/v1/events/deletions?orgId=o&org=o&limit=5",
      "http://a/api/v1/trash?orgId=o&org=o&kind=audiences",
      `http://a/api/v1/trash/${ENTRY}?orgId=o&org=o`,
    ]);
  });
});
