import { describe, expect, it, vi } from "vitest";
import { postmanFromOpenApi } from "./postman.ts";
import { handleLine, uuidv7 } from "./server.ts";

const rpc = async (m: string, params: unknown, f?: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params }), {
      apiUrl: "http://a",
      edgeUrl: "http://e",
      token: "t",
      apiKey: "k",
      propertyId: "p",
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );

describe("mcp", () => {
  it("lists the tools", async () => {
    const r = await rpc("tools/list", {});
    expect(r.result.tools.map((t: { name: string }) => t.name)).toEqual([
      "register_property",
      "send_test_event",
      "list_schemas",
      "get_features",
      "draft_audience",
      "list_audience_drafts",
    ]);
  });
  it("ignores notifications and rejects bad json / methods", async () => {
    expect(
      await handleLine('{"jsonrpc":"2.0","method":"notifications/initialized"}', {} as never),
    ).toBeUndefined();
    expect(JSON.parse((await handleLine("{", {} as never)) ?? "").error.code).toBe(-32700);
    expect((await rpc("nope", {})).error.code).toBe(-32601);
  });
  it("calls the management API with bearer auth", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"id":"p"}'));
    const r = await rpc("tools/call", { name: "register_property", arguments: { orgId: "o" } }, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/properties");
    expect(r.result.content[0].text).toContain('"p"');
  });
  it("reports tool failures as isError", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("no", { status: 403 }));
    const r = await rpc("tools/call", { name: "list_schemas", arguments: { orgId: "o" } }, f);
    expect(r.result.isError).toBe(true);
    const bad = await rpc("tools/call", { name: "get_features", arguments: {} });
    expect(bad.result.content[0].text).toContain("purpose is required");
  });
  it("sends a valid edge envelope with the key header", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"accepted":1}'));
    await rpc("tools/call", { name: "send_test_event", arguments: { event: "e" } }, f);
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>)["x-bivrotha-secret"]).toBe("k");
    const b = JSON.parse(init.body as string);
    expect(b.eventName).toBe("e");
    expect(b.eventId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(uuidv7(0).startsWith("00000000-0000-7")).toBe(true);
  });
  it("drafts audiences through the draft endpoint only (no approve tool)", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("{}"));
    await rpc(
      "tools/call",
      { name: "draft_audience", arguments: { orgId: "o", description: "d" } },
      f,
    );
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/assistant/drafts");
    const names = (await rpc("tools/list", {})).result.tools.map((t: { name: string }) => t.name);
    expect(names.some((n: string) => /approve/.test(n))).toBe(false);
  });
  it("builds a postman collection", () => {
    const c = postmanFromOpenApi({
      info: { title: "T" },
      servers: [{ url: "/api/v1" }],
      paths: {
        "/keys/{id}": { delete: { summary: "x", parameters: [{ name: "id", in: "path" }] } },
      },
    }) as { item: { name: string }[] };
    expect(c.item[0]?.name).toBe("DELETE /keys/{id}");
  });
});
