import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ tombstoned: true }));

describe("tombstone tools", () => {
  it("get_tombstone reads the subject's tombstone", async () => {
    const f = ok();
    await call("get_tombstone", { subject: "u 1" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/consent/tombstones?");
    expect(String(url)).toContain("subject=u+1");
    expect(init?.method ?? "GET").toBe("GET");
  });
  it("lift_tombstone asks for confirmation, then sends the reason", async () => {
    const f = ok();
    const args = { subject: "u1", reason: "signed up again" };
    await call("lift_tombstone", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = await call("lift_tombstone", { ...args, confirm: true }, f);
    expect(f).not.toHaveBeenCalled(); // a bare confirm: true confirms nothing
    const confirmationToken = JSON.parse(held.result.content[0].text).confirmationToken;
    await call("lift_tombstone", { ...args, confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/consent/tombstones?");
    expect(String(url)).toContain("subject=u1");
    expect(init?.method).toBe("DELETE");
    expect(JSON.parse(String(init?.body))).toEqual({ reason: "signed up again" });
  });
});
