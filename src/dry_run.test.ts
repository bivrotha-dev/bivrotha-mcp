import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// DX-74: every write or sensitive tool takes dryRun and can never write because of it.
let n = 0;
const cfg = (extra: Partial<Config> = {}): Config => ({
  apiUrl: `http://dry-${n++}`,
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "00000000-0000-4000-8000-000000000001",
  ...extra,
});
const UUID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
const DRY = { "preference-applied": "dry-run" };
const rpc = async (c: Config, name: string, args: object, method = "tools/call") =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { name, arguments: args } }),
      c,
    )) ?? "null",
  );

/** A fetch that records every request; /agents/me says the API supports dry runs. */
const recorder = (opts: { capable?: boolean; header?: boolean; body?: unknown } = {}) =>
  vi.fn<typeof fetch>(async (url) =>
    String(url).includes("/agents/me")
      ? Response.json({ capabilities: { dryRun: opts.capable ?? true } })
      : Response.json(
          opts.body ?? { dryRun: true, status: 200, resource: {}, diff: [], events: [] },
          { headers: opts.header === false ? {} : DRY },
        ),
  );
const writes = (f: ReturnType<typeof recorder>) =>
  f.mock.calls.filter(([, init]) => (init?.method ?? "GET") !== "GET");

/** Minimal valid-looking arguments from a tool's input schema. */
function sample(schema: Record<string, unknown>): Record<string, unknown> {
  const props = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
  const out: Record<string, unknown> = {};
  for (const k of (schema.required as string[] | undefined) ?? []) {
    const p = props[k] ?? {};
    out[k] = Array.isArray(p.enum)
      ? p.enum[0]
      : p.format === "uuid"
        ? UUID
        : p.type === "array"
          ? []
          : p.type === "object"
            ? {}
            : p.type === "integer" || p.type === "number"
              ? 1
              : p.type === "boolean"
                ? true
                : "x";
  }
  return out;
}

const mutating = TOOLS.filter((t) => t.access !== "read");

describe("dryRun on every write tool (DX-74)", () => {
  it("lists dryRun on every write or sensitive tool", async () => {
    const r = await rpc(cfg(), "", {}, "tools/list");
    const listed = r.result.tools as { name: string; inputSchema: { properties: object } }[];
    for (const t of mutating) {
      const l = listed.find((x) => x.name === t.name);
      expect(l?.inputSchema.properties, t.name).toHaveProperty("dryRun");
    }
  });

  it("sends dryRun=1 on every non-GET request of every write tool, and only to routes that honour it", async () => {
    let sent = 0;
    for (const t of mutating) {
      const f = recorder();
      await rpc(cfg({ fetch: f }), t.name, { ...sample(t.inputSchema), dryRun: true });
      for (const [url, init] of writes(f)) {
        sent++;
        // a few tools (batch, discard_events, release_quarantined_events) carry dryRun in the body
        const inBody = (() => {
          try {
            return JSON.parse(String(init?.body)).dryRun === true;
          } catch {
            return false;
          }
        })();
        if (!inBody) expect(String(url), t.name).toMatch(/[?&]dryRun=1\b/);
        expect(init?.method, t.name).toMatch(/POST|PUT|PATCH|DELETE/);
      }
    }
    expect(sent).toBeGreaterThan(20);
  });

  it("needs no confirmation and answers the dry-run result with the way to apply it", async () => {
    const f = recorder();
    const r = await rpc(cfg({ fetch: f }), "rotate_key", { id: UUID, dryRun: true });
    const [body, hint] = r.result.content;
    expect(JSON.parse(body.text)).toMatchObject({ dryRun: true, status: 200 });
    expect(hint.text).toBe("To apply: call again without dryRun");
    expect(r.result.isError).toBeUndefined();
    const [url, init] = writes(f)[0] ?? [];
    expect(String(url)).toMatch(/\/keys\/.+\/rotate\?.*dryRun=1/);
    expect(init?.method).toBe("POST");
  });

  it("is an error when the answer is not marked as a dry run", async () => {
    const f = recorder({ header: false });
    const r = await rpc(cfg({ fetch: f }), "rotate_key", { id: UUID, dryRun: true });
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("dry run not honoured");
  });

  it("refuses before any write when the API does not report capabilities.dryRun", async () => {
    const f = recorder({ capable: false });
    const r = await rpc(cfg({ fetch: f }), "rotate_key", { id: UUID, dryRun: true });
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("this API does not support dry runs");
    expect(writes(f)).toHaveLength(0);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("checks the capability once per API", async () => {
    const f = recorder();
    const c = cfg({ fetch: f });
    await rpc(c, "rotate_key", { id: UUID, dryRun: true });
    await rpc(c, "revoke_key", { id: UUID, dryRun: true });
    expect(f.mock.calls.filter(([u]) => String(u).includes("/agents/me"))).toHaveLength(1);
  });

  it("refuses a dry run it cannot check without a token", async () => {
    const f = recorder();
    const r = await rpc(cfg({ fetch: f, token: undefined }), "alias_identity", {
      anonymousId: "a",
      accountId: "b",
      dryRun: true,
    });
    expect(r.result.isError).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });

  it("a real call after a dry run still asks for confirmation", async () => {
    const f = recorder();
    const c = cfg({ fetch: f });
    await rpc(c, "rotate_key", { id: UUID, dryRun: true });
    const r = await rpc(c, "rotate_key", { id: UUID });
    expect(JSON.parse(r.result.content[0].text).confirmationRequired).toBe(true);
  });

  it("alias_identity asks the edge for ?dryRun=1 and says nothing was merged", async () => {
    const f = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/agents/me")
        ? Response.json({ capabilities: { dryRun: true } })
        : Response.json(
            { profileId: null, merged: false, accountWasKnown: false, eventsMoved: 0 },
            { headers: DRY },
          ),
    );
    const r = await rpc(cfg({ fetch: f }), "alias_identity", {
      anonymousId: "a",
      accountId: "b",
      dryRun: true,
    });
    expect(String(writes(f)[0]?.[0])).toBe("http://e/v1/alias?dryRun=1");
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({
      dryRun: true,
      wouldHappen: { merged: false },
    });
  });

  it("never sends a write to an edge route that ignores dryRun", async () => {
    const edgeWrites = mutating.filter((t) => t.edge && t.name !== "alias_identity");
    expect(edgeWrites.length).toBeGreaterThan(0);
    for (const t of edgeWrites) {
      const f = recorder();
      await rpc(cfg({ fetch: f }), t.name, { ...sample(t.inputSchema), dryRun: true });
      for (const [url] of writes(f))
        expect(new URL(String(url)).pathname, t.name).toMatch(
          /^\/(v1\/(events|batch|alias|profiles\/[^/]+\/flags\/[^/]+)|api\/v1\/)/,
        );
    }
  });

  it("replace_catalog_items opens the session dry, uploads nothing and counts", async () => {
    const f = vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      if (u.includes("/agents/me")) return Response.json({ capabilities: { dryRun: true } });
      if (init?.method === "POST")
        return Response.json({ dryRun: true, status: 200 }, { headers: DRY });
      return Response.json({ items: [{ id: "a" }, { id: "b" }, { id: "c" }], nextCursor: null });
    });
    const r = await rpc(cfg({ fetch: f }), "replace_catalog_items", {
      items: [{ id: "a" }, { id: "d" }],
      dryRun: true,
    });
    expect(writes(f)).toHaveLength(1);
    expect(String(writes(f)[0]?.[0])).toContain("/catalogs/items/replace?dryRun=1");
    expect(JSON.parse(r.result.content[0].text).counts).toEqual({
      created: 1,
      updated: 1,
      deleted: 2,
    });
  });

  it("a tool with its own dryRun (delete_events) keeps its meaning", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ wouldDelete: 3 }));
    const r = await rpc(cfg({ fetch: f }), "delete_events", { subject: "u1", dryRun: true });
    expect(String(f.mock.calls[0]?.[0])).toContain("dryRun=1");
    expect(f).toHaveBeenCalledTimes(1);
    expect(r.result.isError).toBeUndefined();
  });
});
