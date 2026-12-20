import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const call = async (args: unknown, f: typeof fetch, c: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "install_vocabulary", arguments: args },
      }),
      { apiUrl: "http://a", edgeUrl: "http://e", token: "t", ...c, fetch: f },
    )) ?? "null",
  );

describe("install_vocabulary (EV-47)", () => {
  it("pack installs one named pack; without it every event", async () => {
    const answer = { vocabulary: "1.2.0", events: [{ eventName: "listing_created" }] };
    const f = vi.fn<typeof fetch>(async () => Response.json(answer));
    const res = await call({ orgId: "o1", pack: "marketplace", merge: true }, f);
    expect(res.result.isError).toBeFalsy();
    const first = new URL(String(f.mock.calls[0]?.[0]));
    expect(first.pathname).toBe("/api/v1/schemas/vocabulary");
    expect(first.searchParams.get("pack")).toBe("marketplace");
    expect(first.searchParams.get("merge")).toBe("true");
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    await call({ orgId: "o1" }, f);
    expect(new URL(String(f.mock.calls[1]?.[0])).searchParams.has("pack")).toBe(false);
  });

  it("an unknown pack comes back as the API's 404 unknown_pack", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ error: "unknown_pack", packs: ["core", "marketplace"] }, { status: 404 }),
    );
    const res = await call({ orgId: "o1", pack: "nope" }, f);
    expect(res.result.isError).toBe(true);
    expect(JSON.stringify(res.result)).toContain("unknown_pack");
  });
});
