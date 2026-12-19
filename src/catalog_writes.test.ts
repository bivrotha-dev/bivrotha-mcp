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

describe("catalog write tools (RC-24, RC-27)", () => {
  it("patch_catalog_items sends PATCH with the default catalog", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ updated: 1, notFound: [] }));
    const r = await rpc("patch_catalog_items", { items: [{ id: "a", price: null }] }, f);
    expect(r.result.isError).toBeFalsy();
    const init = f.mock.calls[0]?.[1];
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/catalogs/items");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({
      catalog: "default",
      items: [{ id: "a", price: null }],
    });
  });

  it("import_catalog_items queues an upsert import at once", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "j", status: "queued" }));
    const r = await rpc("import_catalog_items", { url: "https://f.example/a.ndjson" }, f);
    expect(r.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/catalogs/items/import");
    expect(u.searchParams.get("orgId")).toBe("o");
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      catalog: "default",
      url: "https://f.example/a.ndjson",
    });
  });

  it("import_catalog_items with mode replace waits for confirmation", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const r = await rpc(
      "import_catalog_items",
      { url: "https://f.example/a.ndjson", mode: "replace" },
      f,
    );
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ confirmationRequired: true });
    expect(f).not.toHaveBeenCalled();
  });

  it("get_catalog_import reads the status, or the rejects with rejects: true", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ status: "running" }));
    const id = "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f";
    await rpc("get_catalog_import", { id }, f);
    await rpc("get_catalog_import", { id, rejects: true }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe("/api/v1/catalogs/items/import");
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("id")).toBe(id);
    expect(new URL(String(f.mock.calls[1]?.[0])).pathname).toBe(
      "/api/v1/catalogs/items/import/rejects",
    );
  });

  it("get_catalog_import rejects: true returns one array for one line and for several", async () => {
    const id = "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f";
    const l1 = { line: 1, reason: "no id", raw: "{}" };
    const l2 = { line: 4, reason: "not JSON", raw: "x" };
    const many = vi.fn<typeof fetch>(
      async () => new Response(`${JSON.stringify(l1)}\n${JSON.stringify(l2)}\n`),
    );
    const one = vi.fn<typeof fetch>(async () => new Response(`${JSON.stringify(l1)}\n`));
    const a = await rpc("get_catalog_import", { id, rejects: true }, many);
    const b = await rpc("get_catalog_import", { id, rejects: true }, one);
    expect(a.result.isError).toBeFalsy();
    expect(JSON.parse(a.result.content[0].text)).toEqual([l1, l2]);
    expect(JSON.parse(b.result.content[0].text)).toEqual([l1]);
  });
});
