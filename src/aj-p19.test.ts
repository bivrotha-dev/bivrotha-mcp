import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const J = "11111111-1111-4111-8111-111111111111";
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (method: string, params: unknown, f?: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), {
      ...base,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const call = (name: string, args: unknown, f: typeof fetch) =>
  rpc("tools/call", { name, arguments: args }, f);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const urlOf = (f: ReturnType<typeof ok>, i = 0) => new URL(String(f.mock.calls[i]?.[0]));

describe("journey versions and goal stats tools (AJ-42, AJ-55)", () => {
  it("journey_versions and journey_version are reads; journey_activate is a write", async () => {
    const { tools } = (await rpc("tools/list", {})).result as {
      tools: { name: string; annotations?: { readOnlyHint?: boolean } }[];
    };
    const hint = (n: string) => tools.find((t) => t.name === n)?.annotations?.readOnlyHint;
    expect(hint("journey_versions")).toBe(true);
    expect(hint("journey_version")).toBe(true);
    expect(hint("journey_activate")).toBeFalsy();
  });

  it("journey_versions lists with the page parameters", async () => {
    const f = ok({ items: [] });
    await call("journey_versions", { id: J, limit: 5, cursor: "c" }, f);
    const u = urlOf(f);
    expect(u.pathname).toBe(`/api/v1/journeys/${J}/versions`);
    expect([u.searchParams.get("limit"), u.searchParams.get("cursor")]).toEqual(["5", "c"]);
  });

  it("journey_version reads one version, or the diff with against", async () => {
    const f = ok({ version: 2 });
    await call("journey_version", { id: J, version: 2, case: "camel" }, f);
    expect(urlOf(f).pathname).toBe(`/api/v1/journeys/${J}/versions/2`);
    expect(urlOf(f).searchParams.get("case")).toBe("camel");
    const g = ok({ added: [] });
    await call("journey_version", { id: J, version: 3, against: 1 }, g);
    expect(urlOf(g).pathname).toBe(`/api/v1/journeys/${J}/versions/3/diff`);
    expect(urlOf(g).searchParams.get("against")).toBe("1");
  });

  it("journey_activate posts the running mode", async () => {
    const f = ok({ id: J, version: 3, sourceVersion: 1 });
    await call("journey_activate", { id: J, version: 1, running: "move" }, f);
    const [u, init] = f.mock.calls[0] as [string, RequestInit];
    expect(new URL(String(u)).pathname).toBe(`/api/v1/journeys/${J}/versions/1/activate`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ orgId: "o", running: "move" });
  });

  it("journey_stats passes the goal window, the range, the grain and the version", async () => {
    const f = ok({});
    await call(
      "journey_stats",
      {
        id: J,
        goal: "purchase",
        windowSecs: 3600,
        from: "2026-12-01",
        to: "2026-12-19",
        grain: "day",
        version: 2,
      },
      f,
    );
    const q = urlOf(f).searchParams;
    expect(Object.fromEntries(q)).toMatchObject({
      goal: "purchase",
      windowSecs: "3600",
      from: "2026-12-01",
      to: "2026-12-19",
      grain: "day",
      version: "2",
    });
  });
});
