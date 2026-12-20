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
      { apiUrl: "http://a", edgeUrl: "http://e", apiKey: "t", ...c, fetch: f },
    )) ?? "null",
  );
const view = { source: "default", property: null, rules: {}, stored: {} };

describe("profile state rules tools", () => {
  it("get reads the scope's rules", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json(view));
    const res = await call("get_profile_state_rules", { orgId: ORG, property: PROP }, f);
    expect(res.result.isError).toBeFalsy();
    const [url] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.pathname).toBe("/api/v1/profiles/state-rules");
    expect(u.searchParams.get("orgId")).toBe(ORG);
    expect(u.searchParams.get("property")).toBe(PROP);
  });

  it("put sends only what it was given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json(view));
    const res = await call(
      "put_profile_state_rules",
      { orgId: ORG, intent: { windowDays: 14 } },
      f,
    );
    expect(res.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.pathname).toBe("/api/v1/profiles/state-rules");
    expect(u.searchParams.get("property")).toBeNull();
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ intent: { windowDays: 14 } });
  });

  it("put is a write tool, so a read-only server does not list it", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = JSON.parse(out ?? "null").result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain("get_profile_state_rules");
    expect(names).not.toContain("put_profile_state_rules");
  });
});
