import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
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
const hit = (f: ReturnType<typeof ok>) => {
  const [url, init] = f.mock.calls[0] ?? [];
  return { url: new URL(String(url)), init: (init ?? {}) as RequestInit };
};

describe("journey template tools (AJ-60)", () => {
  it("list_journey_templates reads the public list", async () => {
    const f = ok({ templates: [] });
    await rpc("list_journey_templates", {}, f);
    expect(hit(f).url.pathname).toBe("/api/v1/journeys/templates");
    expect(hit(f).init.method ?? "GET").toBe("GET");
  });

  it("create_journey needs the user's confirmation, then posts the template", async () => {
    const args = {
      name: "Cart",
      template: { key: "abandoned_cart", destination: "d1", params: { waitSecs: 60 } },
    };
    const first = ok();
    const held = await rpc("create_journey", args, first);
    expect(first).not.toHaveBeenCalled();
    const token = JSON.parse(held.result.content[0].text).confirmationToken as string;
    const f = ok({ id: "j1", version: 1 });
    await rpc("create_journey", { ...args, confirmationToken: token }, f);
    expect(hit(f).url.pathname).toBe("/api/v1/journeys");
    expect(hit(f).init.method).toBe("POST");
    expect(JSON.parse(String(hit(f).init.body))).toEqual({ ...args, orgId: "o" });
  });
});
