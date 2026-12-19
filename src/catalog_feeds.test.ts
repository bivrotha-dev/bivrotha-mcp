import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "catalog_feeds", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const sent = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return {
    url: String(url),
    method: init?.method ?? "GET",
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};
const ID = "7f1c2a4e-3b5d-4e6f-8a9b-0c1d2e3f4a5b";

describe("catalog_feeds tool", () => {
  it("lists feeds and the column names", async () => {
    const f = ok([]);
    await rpc({ action: "list" }, f);
    await rpc({ action: "columns" }, f);
    expect(sent(f, 0)).toMatchObject({ url: "http://a/api/v1/catalogs/feeds?orgId=o&org=o" });
    expect(sent(f, 1).url).toBe("http://a/api/v1/catalogs/feeds/columns?orgId=o&org=o");
  });

  it("creates with a fieldMap and updates in place with PATCH", async () => {
    const f = ok({});
    await rpc(
      {
        action: "create",
        catalog: "shop",
        url: "https://h.test/p.xml",
        format: "product_xml",
        fieldMap: { owner: "custom_label_0" },
      },
      f,
    );
    await rpc({ action: "update", feedId: ID, everyMinutes: 5 }, f);
    expect(sent(f, 0)).toMatchObject({
      method: "POST",
      body: {
        catalog: "shop",
        url: "https://h.test/p.xml",
        format: "product_xml",
        fieldMap: { owner: "custom_label_0" },
      },
    });
    expect(sent(f, 1)).toEqual({
      url: `http://a/api/v1/catalogs/feeds?orgId=o&org=o&id=${ID}`,
      method: "PATCH",
      body: { everyMinutes: 5 },
    });
  });

  it("runs (full or not) and asks before rotating or deleting", async () => {
    const f = ok({});
    await rpc({ action: "run", feedId: ID, full: true }, f);
    expect(sent(f, 0).url).toBe(
      `http://a/api/v1/catalogs/feeds/run?orgId=o&org=o&id=${ID}&full=true`,
    );
    const held = await rpc({ action: "rotate_token", feedId: ID }, f);
    expect(held.result.content[0].text).toContain("confirmationRequired");
    expect(f).toHaveBeenCalledOnce();
    const token = async (a: object) => {
      const r = await rpc(a, f);
      return JSON.parse(r.result.content[0].text).confirmationToken as string;
    };
    const rotate = { action: "rotate_token", feedId: ID };
    await rpc({ ...rotate, confirmationToken: await token(rotate) }, f);
    expect(sent(f, 1)).toMatchObject({ method: "POST" });
    expect(sent(f, 1).url).toContain("/catalogs/feeds/rotate-token?");
    const del = { action: "delete", feedId: ID };
    await rpc({ ...del, confirmationToken: await token(del) }, f);
    expect(sent(f, 2).method).toBe("DELETE");
  });
});
