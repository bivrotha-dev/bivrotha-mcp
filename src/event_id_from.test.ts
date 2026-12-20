import { describe, expect, it } from "vitest";
import { handleLine } from "./server.ts";

const cfg = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "bvk_x",
  propertyId: "p",
};
type Reply = { result: { isError?: boolean; content: { text: string }[] } };
const call = async (name: string, args: Record<string, unknown>, fetchFn?: typeof fetch) => {
  const line = { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } };
  const conf = { ...cfg, ...(fetchFn ? { fetch: fetchFn } : {}) };
  const out = await handleLine(JSON.stringify(line), conf);
  const { result } = JSON.parse(out ?? "{}") as Reply;
  const text = result.content[0]?.text ?? "null";
  return { error: !!result.isError, body: result.isError ? text : JSON.parse(text) };
};

describe("event_id_from (EV-18)", () => {
  it("derives the id every SDK derives", async () => {
    const r = await call("event_id_from", { namespace: "orders", parts: ["shop-1", "o-1"] });
    expect(r).toEqual({ error: false, body: { eventId: "d72073ef-d70a-5982-b204-85f530e3f834" } });
  });
  it("refuses empty parts and a non-string part", async () => {
    expect((await call("event_id_from", { namespace: "orders", parts: [] })).error).toBe(true);
    expect((await call("event_id_from", { namespace: "orders", parts: [1] })).error).toBe(true);
  });
});

describe("send_test_event dedupeKey", () => {
  it("sends it in the envelope and returns the edge's answer as it is", async () => {
    let sent: Record<string, unknown> = {};
    const f = (async (_u: string, init?: { body?: string }) => {
      sent = JSON.parse(init?.body ?? "{}");
      const body = { replayed: true, duplicate: 1, payloadMismatches: 1 };
      return new Response(JSON.stringify(body), { status: 202 });
    }) as unknown as typeof fetch;
    const r = await call("send_test_event", { event: "purchase", dedupeKey: "order:o-1" }, f);
    expect(sent.dedupeKey).toBe("order:o-1");
    const response = (r.body as { response: unknown }).response;
    expect(response).toMatchObject({ replayed: true, payloadMismatches: 1 });
  });
});

describe("send_test_event groups (EV-91)", () => {
  it("sends the groups map in the envelope", async () => {
    let sent: Record<string, unknown> = {};
    const f = (async (_u: string, init?: { body?: string }) => {
      sent = JSON.parse(init?.body ?? "{}");
      return new Response(JSON.stringify({ status: "accepted" }), { status: 202 });
    }) as unknown as typeof fetch;
    const groups = { store: "981", business: "12" };
    await call("send_test_event", { event: "listing_created", groups }, f);
    expect(sent.groups).toEqual(groups);
    await call("send_test_event", { event: "listing_created" }, f);
    expect(sent).not.toHaveProperty("groups");
  });
});
