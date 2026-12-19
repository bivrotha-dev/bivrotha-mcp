import { describe, expect, it, vi } from "vitest";
import { deprecationCheck } from "./_deprecations.ts";
import { tool } from "./list_deprecations.ts";

const item = (key: string, daysLeft: number) => ({
  kind: "route",
  key,
  count: 4,
  lastSeenAt: "2026-12-19T10:00:00.000Z",
  lastActor: "u1",
  successor: "/api/v1/audiences",
  since: "2026-12-17",
  sunset: "2027-12-31",
  daysLeft,
});
const report = (items: unknown[], sdkVersions: unknown[] = []) => ({
  windowDays: 30,
  items,
  sdkVersions,
  clean: !items.length,
});
const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o1",
  fetch: f,
});
const reply = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));

describe("list_deprecations (DX-54)", () => {
  it("is a read tool that asks GET /deprecations for the org and window", async () => {
    const f = reply(report([item("GET /api/v1/segments", 300)]));
    const out = (await tool.run({ days: 7 }, cfg(f))) as { items: { key: string }[] };
    expect(tool.access).toBe("read");
    expect(out.items[0]?.key).toBe("GET /api/v1/segments");
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/deprecations?orgId=o1&org=o1&days=7",
    );
  });

  it("leaves the window to the server when days is not given", async () => {
    const f = reply(report([]));
    await tool.run({}, cfg(f));
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/deprecations?orgId=o1&org=o1");
  });
});

describe("doctor: deprecations check (DX-54)", () => {
  it("ok when nothing is in use", async () => {
    expect(await deprecationCheck(cfg(reply(report([]))), "o1")).toMatchObject({
      name: "deprecations",
      status: "ok",
    });
  });

  it("warns with count, successor and sunset; fails under 30 days, not at 30", async () => {
    const one = reply(report([item("GET /api/v1/segments", 300)]));
    const warn = await deprecationCheck(cfg(one), "o1");
    expect(warn.status).toBe("warn");
    expect(warn.detail).toContain(
      "GET /api/v1/segments (4 calls; use /api/v1/audiences; sunset 2027-12-31, 300 days left)",
    );
    expect((await deprecationCheck(cfg(reply(report([item("x", 29)]))), "o1")).status).toBe("fail");
    expect((await deprecationCheck(cfg(reply(report([item("x", 30)]))), "o1")).status).toBe("warn");
  });

  it("warns about an SDK version below the minimum", async () => {
    const r = report([], [{ sdk: "node", version: "0.1.0", status: "below_min_supported" }]);
    const c = await deprecationCheck(cfg(reply(r)), "o1");
    expect(c.status).toBe("warn");
    expect(c.detail).toContain("node 0.1.0 is below the minimum supported version");
  });

  it("skips on a server without the route", async () => {
    const c = await deprecationCheck(cfg(reply({ error: "not_found" }, 404)), "o1");
    expect(c.status).toBe("skip");
  });
});
