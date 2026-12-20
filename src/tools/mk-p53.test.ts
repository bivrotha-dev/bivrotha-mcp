import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const call = async (name: string, args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch: f } as Config,
    )) ?? "null",
  );

describe("computed-trait sets and suggestion feedback tools (MK-92, MK-93)", () => {
  it("list_computed_trait_sets reads GET /computed-traits/sets", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json([{ name: "listing_priors" }]));
    const res = await call("list_computed_trait_sets", { orgId: "o1" }, f);
    expect(res.result.isError).toBeFalsy();
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/computed-traits/sets");
    expect(u.searchParams.get("orgId")).toBe("o1");
  });

  it("install_computed_trait_set posts the name with version and merge", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ installed: [] }));
    await call(
      "install_computed_trait_set",
      { orgId: "o1", name: "listing_priors", version: 1, merge: true },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/computed-traits/sets/listing_priors");
    expect(u.searchParams.get("version")).toBe("1");
    expect(u.searchParams.get("merge")).toBe("true");
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    await call("install_computed_trait_set", { orgId: "o1", name: "conversation_signals" }, f);
    const v = new URL(String(f.mock.calls[1]?.[0]));
    expect(v.searchParams.has("version")).toBe(false);
    expect(v.searchParams.has("merge")).toBe(false);
  });

  it("lookup_profile passes set to read one installed set", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ computed: {} }));
    await call("lookup_profile", { orgId: "o1", subject: "u1", set: "listing_priors" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/profiles");
    expect(u.searchParams.get("set")).toBe("listing_priors");
  });

  it("suggestions_report passes the feature, model and window", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ lines: [] }));
    await call(
      "suggestions_report",
      { orgId: "o1", feature: "listing_draft", model: "m", from: "2026-12-01" },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/suggestions/report");
    expect(u.searchParams.get("feature")).toBe("listing_draft");
    expect(u.searchParams.get("model")).toBe("m");
    expect(u.searchParams.get("from")).toBe("2026-12-01");
  });
});
