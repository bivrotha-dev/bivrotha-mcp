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

describe("sandbox tools (DX-78)", () => {
  it("sandbox_status reads GET /agents/sandbox, for the bound sandbox or an org", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ status: "ready" }));
    await call("sandbox_status", {}, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/agents/sandbox");
    await call("sandbox_status", { orgId: ORG }, f);
    expect(String(f.mock.calls[1]?.[0])).toBe(`http://a/api/v1/agents/sandbox?orgId=${ORG}`);
  });

  it("reset_sandbox asks first, then posts the reset with the token it issued", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ status: "running" }));
    const first = await call("reset_sandbox", { orgId: ORG, seed: "saas" }, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(text(first));
    expect(held.confirmationRequired).toBe(true);
    await call(
      "reset_sandbox",
      { orgId: ORG, seed: "saas", confirmationToken: held.confirmationToken },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/agents/sandbox/reset");
    expect(JSON.parse(String(init?.body))).toEqual({ orgId: ORG, seed: "saas" });
  });

  it("a read-only server lists sandbox_status but not reset_sandbox", async () => {
    const out = await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      { apiUrl: "http://a", edgeUrl: "http://e", readOnly: true },
    );
    const names = (
      JSON.parse(out ?? "{}") as { result: { tools: { name: string }[] } }
    ).result.tools.map((t) => t.name);
    expect(names).toContain("sandbox_status");
    expect(names).not.toContain("reset_sandbox");
  });
});
