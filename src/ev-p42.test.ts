import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

// send_test_event is an edge tool: it is listed only with an edge key (apiKey + propertyId)
const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o",
  apiKey: "k",
  propertyId: "p",
};
const rpc = async (name: string, args: unknown, f: typeof fetch) =>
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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("group subjects and hierarchy (EV-92, EV-93)", () => {
  it("send_test_event makes the group the whole subject", async () => {
    const f = ok({ accepted: 1 });
    await rpc("send_test_event", { event: "stock_counted", groupSubject: "store:981" }, f);
    const body = JSON.parse(String(f.mock.calls[0]?.[1]?.body));
    expect(body.subject).toEqual({ groupId: "store:981" });
  });

  it("send_test_event refuses a person beside the group", async () => {
    const f = ok();
    const r = await rpc(
      "send_test_event",
      { event: "x", groupSubject: "store:981", accountId: "a1" },
      f,
    );
    expect(f).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).toMatch(/whole subject/);
  });

  it("put_group sends parent, null included; list_groups and get_group pass parent and rollup", async () => {
    const f = ok({ groupId: "store:981", ok: true });
    await rpc("put_group", { group: "store:981", parent: null }, f);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({ parent: null });
    const g = ok();
    await rpc("list_groups", { kind: "store", parent: "business:12" }, g);
    const q = new URL(String(g.mock.calls[0]?.[0])).searchParams;
    expect([q.get("kind"), q.get("parent")]).toEqual(["store", "business:12"]);
    const h = ok();
    await rpc("get_group", { group: "business:12", rollup: "descendants" }, h);
    expect(new URL(String(h.mock.calls[0]?.[0])).searchParams.get("rollup")).toBe("descendants");
  });
});
