import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const run = async (name: string, args: unknown) => {
  const f = vi.fn<typeof fetch>(async () => Response.json({ ok: true }));
  await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { ...base, fetch: f },
  );
  const [url, init] = f.mock.calls[0] ?? [];
  return {
    path: new URL(String(url)).pathname,
    query: Object.fromEntries(new URL(String(url)).searchParams),
    method: init?.method ?? "GET",
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};
const id = "2c3b8d3e-0d54-4d59-8c0a-3a9d4a1d1a11";

describe("alert tools (OP-77, OP-78, OP-80, OP-82)", () => {
  it("alert_rules_get reads the org's or a property's rules", async () => {
    expect(await run("alert_rules_get", { propertyId: id })).toMatchObject({
      path: "/api/v1/observability/rules",
      method: "GET",
      query: { orgId: "o", propertyId: id },
    });
  });
  it("alert_rules_set puts the rules and the org default re-notify", async () => {
    const r = await run("alert_rules_set", {
      rules: [{ kind: "volume_zero", threshold: 10, mutedUntil: null }],
      renotifyMinutes: 30,
    });
    expect(r).toMatchObject({ path: "/api/v1/observability/rules", method: "PUT" });
    expect(r.body).toEqual({
      rules: [{ kind: "volume_zero", threshold: 10, mutedUntil: null }],
      renotifyMinutes: 30,
    });
  });
  it("alert_channel_update patches only what was given", async () => {
    const r = await run("alert_channel_update", {
      id,
      filter: { environments: ["prod"] },
      active: false,
    });
    expect(r).toMatchObject({ path: `/api/v1/observability/channels/${id}`, method: "PATCH" });
    expect(r.body).toEqual({ active: false, filter: { environments: ["prod"] } });
  });
  it("alert_channel_test posts the test parameters", async () => {
    const r = await run("alert_channel_test", { id, kind: "volume_zero", severity: "critical" });
    expect(r).toMatchObject({ path: `/api/v1/observability/channels/${id}/test`, method: "POST" });
    expect(r.body).toEqual({ kind: "volume_zero", severity: "critical" });
  });
  it("alerts_list sends the filters and the cursor", async () => {
    const r = await run("alerts_list", {
      state: "all",
      kind: "volume_zero",
      limit: 5,
      cursor: "c",
    });
    expect(r).toMatchObject({
      path: "/api/v1/observability/alerts",
      method: "GET",
      query: { orgId: "o", state: "all", kind: "volume_zero", limit: "5", cursor: "c" },
    });
  });
  it("alert_ack acknowledges, or takes it back", async () => {
    expect(await run("alert_ack", { id, note: "on it" })).toMatchObject({
      path: `/api/v1/observability/alerts/${id}/ack`,
      body: { note: "on it" },
    });
    expect(await run("alert_ack", { id, unack: true })).toMatchObject({
      path: `/api/v1/observability/alerts/${id}/unack`,
      body: {},
    });
  });
  it("alert_snooze sends minutes or until", async () => {
    expect((await run("alert_snooze", { id, minutes: 60 })).body).toEqual({ minutes: 60 });
    expect((await run("alert_snooze", { id, until: "2026-12-20T00:00:00Z" })).body).toEqual({
      until: "2026-12-20T00:00:00Z",
    });
  });
});
