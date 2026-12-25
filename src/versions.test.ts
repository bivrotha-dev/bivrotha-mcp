import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (method: string, params: unknown, f?: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), {
      ...base,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const call = (name: string, args: unknown, f: typeof fetch) =>
  rpc("tools/call", { name, arguments: args }, f);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("configuration history tools", () => {
  it("lists both tools with their access and required arguments", async () => {
    const { tools } = (await rpc("tools/list", {})).result as {
      tools: {
        name: string;
        inputSchema: { required: string[]; properties: Record<string, unknown> };
        annotations?: { readOnlyHint?: boolean };
      }[];
    };
    const list = tools.find((t) => t.name === "list_versions");
    const revert = tools.find((t) => t.name === "revert_version");
    expect(list?.inputSchema.required).toEqual(["kind", "id"]);
    expect(list?.annotations?.readOnlyHint).toBe(true);
    expect(revert?.inputSchema.required).toEqual(["kind", "id", "version"]);
    expect(revert?.annotations?.readOnlyHint).toBeFalsy();
    // a sensitive kind takes the confirmation token
    expect(Object.keys(revert?.inputSchema.properties ?? {})).toContain("confirmationToken");
  });

  it("list_versions reads GET /versions/{kind}/{id} and one version with its diff", async () => {
    const f = ok({ items: [], nextCursor: null });
    const listed = await call("list_versions", { kind: "audiences", id: "p1/checkout" }, f);
    expect(listed.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/versions/audiences/p1%2Fcheckout");
    expect(u.searchParams.get("orgId")).toBe("o");

    const g = ok({ version: 3 });
    const args = { kind: "audiences", id: "p1/checkout", version: 3, diffAgainst: 2 };
    await call("list_versions", args, g);
    const v = new URL(String(g.mock.calls[0]?.[0]));
    expect(v.pathname).toBe("/api/v1/versions/audiences/p1%2Fcheckout/3");
    expect(v.searchParams.get("diff")).toBe("2");

    const missing = await call("list_versions", { kind: "audiences" }, g);
    expect(missing.result?.isError ?? missing.error).toBeTruthy();
  });

  it("revert_version POSTs the revert with the approval and environment headers", async () => {
    const f = ok({ version: 4, revertedTo: 2, changed: true });
    const r = await call(
      "revert_version",
      {
        kind: "audiences",
        id: "p1/checkout",
        version: 2,
        approval: "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f",
        confirmEnvironment: "prod",
      },
      f,
    );
    expect(r.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/versions/audiences/p1%2Fcheckout/2/revert");
    expect(init?.method).toBe("POST");
    const h = new Headers(init?.headers);
    expect(h.get("x-config-approval")).toBe("018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f");
    expect(h.get("x-confirm-environment")).toBe("prod");
  });

  it("asks for confirmation before reverting a sensitive kind, and sends nothing until then", async () => {
    const f = ok({ version: 3 });
    const args = { kind: "destinations", id: "d1", version: 1 };
    const first = await call("revert_version", args, f);
    expect(f).not.toHaveBeenCalled();
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    expect(confirmationToken).toBeTruthy();
    await call("revert_version", { ...args, confirmationToken }, f);
    expect(f).toHaveBeenCalledOnce();
  });
});
