import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// OP-12: every tool that takes an org takes `environment` (prod, staging or dev): the environment data
// space the call reads and writes, sent as ?environment=. A tool with an `environment` of its own (the
// environment of a property) keeps its meaning.
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };
const rpc = async (m: string, params: unknown, f?: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params }), {
      ...base,
      ...extra,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const seen = () => {
  const urls: string[] = [];
  const f = vi.fn<typeof fetch>(async (u) => {
    urls.push(String(u));
    return Response.json([]);
  });
  return { urls, f };
};

describe("environment data space (OP-12)", () => {
  it("is offered by the tools that take an org, and by none that has its own environment", async () => {
    const list = await rpc("tools/list", {});
    const byName = new Map<string, { inputSchema: { properties: Record<string, unknown> } }>(
      list.result.tools.map((t: { name: string }) => [t.name, t]),
    );
    expect(byName.get("list_properties")?.inputSchema.properties.environment).toMatchObject({
      enum: ["prod", "staging", "dev"],
    });
    const own = TOOLS.filter(
      (t) => "environment" in ((t.inputSchema as { properties?: object }).properties ?? {}),
    );
    for (const t of own)
      expect(
        JSON.stringify(byName.get(t.name)?.inputSchema.properties.environment ?? null),
      ).not.toContain("Environment data space");
  });

  it("sends ?environment= for the call's argument, and the config default without one", async () => {
    const a = seen();
    await rpc("tools/call", { name: "list_properties", arguments: { environment: "dev" } }, a.f);
    expect(new URL(a.urls[0] as string).searchParams.get("environment")).toBe("dev");
    const b = seen();
    await rpc("tools/call", { name: "list_properties", arguments: {} }, b.f, {
      environment: "staging",
    });
    expect(new URL(b.urls[0] as string).searchParams.get("environment")).toBe("staging");
    // the argument beats the default, and production adds nothing
    const c = seen();
    await rpc("tools/call", { name: "list_properties", arguments: { environment: "prod" } }, c.f, {
      environment: "dev",
    });
    expect(new URL(c.urls[0] as string).searchParams.has("environment")).toBe(false);
    const d = seen();
    await rpc("tools/call", { name: "list_properties", arguments: {} }, d.f);
    expect(new URL(d.urls[0] as string).searchParams.has("environment")).toBe(false);
  });

  it("refuses a value that is not prod, staging or dev", async () => {
    const a = seen();
    const r = await rpc(
      "tools/call",
      { name: "list_properties", arguments: { environment: "qa" } },
      a.f,
    );
    expect(r.result.isError).toBe(true);
    expect(a.urls).toEqual([]);
  });
});
