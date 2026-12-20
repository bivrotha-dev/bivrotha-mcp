import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const call = async (name: string, args: object, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", ...c, fetch: f },
    )) ?? "null",
  );
const ORG = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
const text = (r: { result: { content: { text: string }[] } }) => r.result.content[0]?.text ?? "";

describe("sandbox lifecycle tools (OP-105)", () => {
  it("list_sandboxes reads GET /agents/sandboxes, with the org when one is known", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json([]));
    await call("list_sandboxes", {}, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/agents/sandboxes");
    await call("list_sandboxes", { orgId: ORG }, f);
    expect(String(f.mock.calls[1]?.[0])).toBe(`http://a/api/v1/agents/sandboxes?orgId=${ORG}`);
  });

  it("delete_sandbox asks first, then deletes with the token it issued", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ orgId: ORG, deleted: true }));
    const first = await call("delete_sandbox", { orgId: ORG }, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(text(first));
    expect(held.confirmationRequired).toBe(true);
    await call("delete_sandbox", { orgId: ORG, confirmationToken: held.confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe(`http://a/api/v1/agents/sandboxes/${ORG}`);
    expect(init?.method).toBe("DELETE");
  });

  it("a read-only server lists list_sandboxes but not delete_sandbox", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = (
      JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }
    ).result.tools.map((t) => t.name);
    expect(names).toContain("list_sandboxes");
    expect(names).not.toContain("delete_sandbox");
  });
});
