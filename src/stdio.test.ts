import { describe, expect, it, vi } from "vitest";
import type { Config } from "./server.ts";
import { stdioServer } from "./stdio.ts";

const ID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
// JSON read back from the server's output; its shape is asserted where it is used.
type Msg = ReturnType<typeof JSON.parse>;

function harness(timeoutMs?: number) {
  const f = vi.fn<typeof fetch>(async () => Response.json({ secret: "bvk_new" }));
  const cfg: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch: f };
  const out: Msg[] = [];
  const onLine = stdioServer(cfg, (l) => out.push(JSON.parse(l)), timeoutMs);
  const send = (m: Msg) => onLine(JSON.stringify(m));
  const until = async (pred: (m: Msg) => boolean) => {
    for (let i = 0; i < 500; i++) {
      const m = out.find(pred);
      if (m) return m;
      await new Promise((r) => setTimeout(r, 2));
    }
    throw new Error("no such message");
  };
  const init = (capabilities: object) =>
    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { capabilities } });
  const rotate = () =>
    send({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "rotate_key", arguments: { orgId: "o", id: ID } },
    });
  return { f, out, send, until, init, rotate };
}
const reply = (id: string, result: object) => ({ jsonrpc: "2.0", id, result });

describe("stdio elicitation", () => {
  it("asks through the client and runs the tool when the user accepts", async () => {
    const h = harness();
    await h.init({ elicitation: {} });
    const call = h.rotate();
    const ask = await h.until((m) => m.method === "elicitation/create");
    expect(ask.id).toMatch(/^bvc_/);
    expect(ask.params.message).toContain(ID);
    expect(ask.params.requestedSchema.required).toEqual(["approve"]);
    expect(h.f).not.toHaveBeenCalled();
    await h.send(reply(ask.id, { action: "accept", content: { approve: true } }));
    await call;
    const done = h.out.find((m) => m.id === 5);
    expect(done?.result.content[0].text).toContain("bvk_new");
    expect(h.f).toHaveBeenCalledOnce();
  });

  it("keeps serving other messages while the user decides", async () => {
    const h = harness();
    await h.init({ elicitation: {} });
    const call = h.rotate();
    const ask = await h.until((m) => m.method === "elicitation/create");
    await h.send({ jsonrpc: "2.0", id: 9, method: "ping" });
    expect(h.out.find((m) => m.id === 9)?.result).toEqual({});
    await h.send(reply(ask.id, { action: "decline" }));
    await call;
  });

  it("a declined question ends with Declined by the user", async () => {
    const h = harness();
    await h.init({ elicitation: {} });
    const call = h.rotate();
    const ask = await h.until((m) => m.method === "elicitation/create");
    await h.send(reply(ask.id, { action: "decline" }));
    await call;
    expect(h.out.find((m) => m.id === 5)?.result).toMatchObject({
      isError: true,
      content: [{ text: "Declined by the user." }],
    });
    expect(h.f).not.toHaveBeenCalled();
  });

  it("no answer in time falls back to a confirmation token", async () => {
    const h = harness(20);
    await h.init({ elicitation: {} });
    await h.rotate();
    const body = JSON.parse(h.out.find((m) => m.id === 5)?.result.content[0].text);
    expect(body).toMatchObject({ confirmationRequired: true });
    expect(body.confirmationToken).toMatch(/^bvc_/);
    expect(h.f).not.toHaveBeenCalled();
  });

  it("a client error answer falls back to a confirmation token", async () => {
    const h = harness();
    await h.init({ elicitation: {} });
    const call = h.rotate();
    const ask = await h.until((m) => m.method === "elicitation/create");
    await h.send({ jsonrpc: "2.0", id: ask.id, error: { code: -32601, message: "no" } });
    await call;
    expect(h.out.find((m) => m.id === 5)?.result.content[0].text).toContain("confirmationToken");
  });

  it("a client that did not declare the capability is never asked", async () => {
    const h = harness();
    await h.init({});
    await h.rotate();
    expect(h.out.some((m) => m.method === "elicitation/create")).toBe(false);
    expect(h.out.find((m) => m.id === 5)?.result.content[0].text).toContain("confirmationToken");
  });

  it("an unexpected response is dropped without an answer", async () => {
    const h = harness();
    await h.send(reply("bvc_nothing_asked", { action: "accept" }));
    expect(h.out).toEqual([]);
  });

  it("answers a parse error", async () => {
    const h = harness();
    await stdioServer({ apiUrl: "a", edgeUrl: "e" }, (l) => h.out.push(JSON.parse(l)))("{");
    expect(h.out[0]?.error.code).toBe(-32700);
  });
});
