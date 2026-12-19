import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (args: unknown, f: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "retention_preview", arguments: args },
      }),
      { ...base, ...extra, fetch: f },
    )) ?? "null",
  );

describe("retention_preview (CS-54)", () => {
  it("asks the dry run and returns its counts with the ceiling", async () => {
    const preview = {
      dryRun: true,
      wouldDelete: { events: 12, oldestOccurredAt: null, byEventName: [] },
      alreadyOverdue: 0,
    };
    const f = vi.fn<typeof fetch>(async (_url, init) =>
      Response.json(init?.method === "PUT" ? preview : { policies: [], maxDays: 395 }),
    );
    const r = await call({ region: "EU", days: 30 }, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/retention?orgId=o&org=o");
    expect(f.mock.calls[1]?.[0]).toBe("http://a/api/v1/retention?dryRun=1");
    expect(f.mock.calls[1]?.[1]?.method).toBe("PUT");
    expect(JSON.parse(String(f.mock.calls[1]?.[1]?.body))).toEqual({
      orgId: "o",
      policy: { eventName: null, purpose: null, propertyId: null, region: "EU", days: 30 },
    });
    expect(JSON.parse(r.result.content[0].text)).toEqual({ ...preview, maxDays: 395 });
  });

  it("sends nothing to a server without the dry run, and is a read tool", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ policies: [] }));
    const r = await call({ eventName: "page_view", days: 30 }, f);
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("no retention dry run");
    expect(f).toHaveBeenCalledOnce();
    // listed and callable in read-only mode
    const ro = vi.fn<typeof fetch>(async () => Response.json({ policies: [] }));
    await call({ eventName: "page_view", days: 30 }, ro, { readOnly: true });
    expect(ro).toHaveBeenCalledOnce();
  });
});
