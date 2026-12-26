// The webhook tools of DX-41 / DX-90: list_webhook_event_types, redeliver_webhook, replay_webhooks.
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

const items = [
  {
    type: "key.rotate",
    family: "management",
    summary: "An API key was rotated.",
    since: "2026-12-17",
    deprecated: false,
    example: { type: "key.rotate" },
    schema: { type: "object" },
  },
  {
    type: "segment_entered",
    family: "data",
    summary: "Old name.",
    since: "2026-12-17",
    deprecated: true,
    successor: "audience_entered",
    example: {},
    schema: {},
  },
];

describe("webhook tools", () => {
  it("list_webhook_event_types: a short list, a family filter, one full entry", async () => {
    const f = ok({ items });
    const all = JSON.parse((await call("list_webhook_event_types", {}, f)).text);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/webhooks/event-types");
    expect(all.items).toEqual([
      {
        type: "key.rotate",
        family: "management",
        summary: "An API key was rotated.",
        since: "2026-12-17",
      },
      {
        type: "segment_entered",
        family: "data",
        summary: "Old name.",
        since: "2026-12-17",
        deprecated: true,
        successor: "audience_entered",
      },
    ]);
    const data = JSON.parse((await call("list_webhook_event_types", { family: "data" }, f)).text);
    expect(data.items.map((t: { type: string }) => t.type)).toEqual(["segment_entered"]);
    const full = await call("list_webhook_event_types", { type: "key.rotate" }, f);
    const one = JSON.parse(full.text);
    expect(one.example).toEqual({ type: "key.rotate" });
    const none = await call("list_webhook_event_types", { type: "nope" }, f);
    expect(none.isError).toBe(true);
    expect(none.text).toContain("unknown webhook event type nope");
  });

  it("list_webhook_events: the management events, narrowed by prefix and by automatic", async () => {
    const row = (type: string, automatic: boolean) => ({
      type,
      summary: type,
      description: "when",
      detail: ["propertyId"],
      since: "2026-12-19",
      automatic,
      deprecated: false,
    });
    const f = ok({
      items: [
        row("audience.pause", true),
        row("audience.save", false),
        row("destination.pause", true),
      ],
    });
    const all = JSON.parse((await call("list_webhook_events", {}, f)).text);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/webhooks/events");
    expect(all.items).toHaveLength(3);
    const named = JSON.parse((await call("list_webhook_events", { prefix: "audience." }, f)).text);
    expect(named.items.map((t: { type: string }) => t.type)).toEqual([
      "audience.pause",
      "audience.save",
    ]);
    const auto = JSON.parse((await call("list_webhook_events", { automatic: true }, f)).text);
    expect(auto.items.map((t: { type: string }) => t.type)).toEqual([
      "audience.pause",
      "destination.pause",
    ]);
  });

  it("redeliver_webhook posts to the delivery", async () => {
    const f = ok({ id: "d", status: "pending" });
    const r = await call("redeliver_webhook", { orgId: "o", webhookId: "w", deliveryId: "d" }, f);
    expect(r.isError).toBe(false);
    expect(String(f.mock.calls[0]?.[0])).toBe(
      "http://a/api/v1/webhooks/w/deliveries/d/redeliver?orgId=o&org=o",
    );
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
  });

  it("replay_webhooks sends the window and only the filters given", async () => {
    const f = ok({ queued: 3, skipped: 1, nextSince: null });
    const args = { orgId: "o", webhookId: "w", since: "2026-12-18T00:00:00Z" };
    await call("replay_webhooks", args, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/webhooks/w/replay?orgId=o&org=o");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ since: args.since });
    await call("replay_webhooks", { ...args, types: ["key.*"], status: "all", until: "x" }, f);
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body))).toEqual({
      since: args.since,
      until: "x",
      types: ["key.*"],
      status: "all",
    });
    const missing = await call("replay_webhooks", { orgId: "o", webhookId: "w" }, f);
    expect(missing.isError).toBe(true);
  });
});
