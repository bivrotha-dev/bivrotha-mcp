import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ changed: 1 }));

describe("list preference entries (PF-73, PF-75)", () => {
  it("add_preference_entries PATCHes add and ttlDays", async () => {
    const f = ok();
    const add = { hidden_items: ["a", { value: "b", weight: 0.5 }] };
    await call("add_preference_entries", { subject: "u1", add, ttlDays: 30 }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/profiles/preferences?");
    expect(String(url)).toContain("subject=u1");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ add, ttlDays: 30 });
  });

  it("remove_preference_entries PATCHes remove", async () => {
    const f = ok();
    await call("remove_preference_entries", { subject: "u1", remove: { hidden_items: ["a"] } }, f);
    const init = f.mock.calls[0]?.[1];
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ remove: { hidden_items: ["a"] } });
  });

  it("get_preferences pages the hide list and filters the history by key", async () => {
    const f = ok();
    await call("get_preferences", { subject: "u1", hiddenItems: true, cursor: "c1", limit: 50 }, f);
    const u = String(f.mock.calls[0]?.[0]);
    expect(u).toContain("hiddenItems=1");
    expect(u).toContain("cursor=c1");
    await call("get_preferences", { subject: "u1", history: true, key: "brand" }, f);
    expect(String(f.mock.calls[1]?.[0])).toContain("key=brand");
  });
});
