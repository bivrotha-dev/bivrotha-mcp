// The tools of OP-86 and OP-87: get_webhook_delivery, redeliver_webhook_deliveries, delivery_log,
// delivery_log_stats and get_outbound_addresses.
import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };
const call = async (name: string, args: unknown, f: typeof fetch) => {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  const out = JSON.parse((await handleLine(line, { ...base, fetch: f })) ?? "null");
  return { isError: out.result.isError === true, text: String(out.result.content[0].text) };
};
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("webhook delivery and delivery log tools", () => {
  it("get_webhook_delivery reads one delivery", async () => {
    const f = ok({ id: "d", status: "held" });
    const args = { orgId: "o", webhookId: "w", deliveryId: "d" };
    expect((await call("get_webhook_delivery", args, f)).isError).toBe(false);
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/webhooks/w/deliveries/d?orgId=o&org=o",
    );
    expect(f.mock.calls[0]?.[1]?.method ?? "GET").toBe("GET");
  });

  it("redeliver_webhook_deliveries sends the window and only the filters given", async () => {
    const f = ok({ queued: 2, nextSince: null });
    const args = { orgId: "o", webhookId: "w", since: "2026-12-18T00:00:00Z" };
    expect((await call("redeliver_webhook_deliveries", args, f)).isError).toBe(false);
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/webhooks/w/deliveries/redeliver?orgId=o&org=o",
    );
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ since: args.since });
    await call("redeliver_webhook_deliveries", { ...args, status: "held" }, f);
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body))).toEqual({
      since: args.since,
      status: "held",
    });
    const none = await call("redeliver_webhook_deliveries", { orgId: "o", webhookId: "w" }, f);
    expect(none.isError).toBe(true); // since is required
  });

  it("delivery_log and delivery_log_stats pass their filters", async () => {
    const f = ok({ rows: [], series: [] });
    await call("delivery_log", { orgId: "o", source: "alert", outcome: "failed", limit: 10 }, f);
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/observability/deliveries");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      orgId: "o",
      org: "o",
      source: "alert",
      outcome: "failed",
      limit: "10",
    });
    await call("delivery_log_stats", { orgId: "o", source: "destination", bucket: "5m" }, f);
    const stats = new URL(String(f.mock.calls[1]?.[0]));
    expect(stats.pathname).toBe("/api/v1/observability/deliveries/stats");
    expect(stats.searchParams.get("bucket")).toBe("5m");
    expect(stats.searchParams.get("source")).toBe("destination");
  });

  it("get_outbound_addresses reads the public list", async () => {
    const f = ok({ addresses: ["203.0.113.10/32"], nextChange: null });
    const r = await call("get_outbound_addresses", {}, f);
    expect(r.isError).toBe(false);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/meta/outbound-addresses");
  });
});
