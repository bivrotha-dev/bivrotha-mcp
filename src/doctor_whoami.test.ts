import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const cfg: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "bvk_x",
  propertyId: "p1",
};
const doctor = async (f: typeof fetch) => {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "doctor", arguments: { roundTrip: false } },
  });
  const r = JSON.parse((await handleLine(line, { ...cfg, fetch: f })) ?? "null");
  return JSON.parse(r.result.content[0].text);
};

const who = {
  keyType: "secret",
  keyId: "k1",
  scopes: ["ingest"],
  environment: "prod",
  testMode: false,
  plan: "growth",
  quota: {
    accepted_events: { blocked: true, since: "2026-12-18T08:00:00Z" },
    activation_calls: { blocked: false, since: null },
  },
  serverTime: new Date().toISOString(),
};

describe("doctor asks the edge about the key (OP-71)", () => {
  it("adds an edge.key check and the whoami object, before the send", async () => {
    const f = vi.fn<typeof fetch>(async (input) => {
      const u = String(input);
      if (u === "http://e/v1/whoami") return Response.json(who);
      if (u.includes("/known-issues?")) return Response.json({ issues: [] });
      return new Response("", { status: 401 });
    });
    const out = await doctor(f);
    const key = out.checks.find((c: { name: string }) => c.name === "edge.key");
    expect(key.status).toBe("warn");
    expect(key.detail).toContain("key k1 (secret), scopes ingest, prod, plan growth");
    expect(key.detail).toContain("blocked: accepted_events since 2026-12-18T08:00:00Z");
    expect(out.whoami.keyId).toBe("k1");
    const [, init] = f.mock.calls.find(([u]) => String(u) === "http://e/v1/whoami") ?? [];
    expect(JSON.stringify(init?.headers)).toContain("x-bivrotha-secret");
  });

  it("fails on a revoked key and stays silent on an edge without whoami", async () => {
    const answer = (status: number) =>
      vi.fn<typeof fetch>(async (input) => {
        const u = String(input);
        if (u === "http://e/v1/whoami") return new Response('{"error":"bad_secret"}', { status });
        if (u.includes("/known-issues?")) return Response.json({ issues: [] });
        return new Response("", { status: 401 });
      });
    const revoked = await doctor(answer(401));
    expect(revoked.checks.find((c: { name: string }) => c.name === "edge.key")).toMatchObject({
      status: "fail",
    });
    const old = await doctor(answer(404));
    expect(old.checks.some((c: { name: string }) => c.name === "edge.key")).toBe(false);
    expect(old.whoami).toBeUndefined();
  });
});
