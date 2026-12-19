// The held-event tools of EV-37: list_held_events, replay_events, discard_events.
import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };
const call = async (name: string, args: unknown, f: typeof fetch) => {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  const out = JSON.parse((await handleLine(line, { ...base, fetch: f })) ?? "null");
  return { isError: out.result.isError === true, text: String(out.result.content[0].text) };
};
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const org = "4e2d1c0b-9a8f-4e7d-b6c5-a4b3c2d1e0f9";

describe("held-event tools", () => {
  it("list_held_events sends the filter and a limit to GET /events", async () => {
    const f = ok({ items: [], nextCursor: null, counts: [] });
    await call("list_held_events", { orgId: org, state: "quarantined", reason: "policy:" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/events");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      state: "quarantined",
      reason: "policy:",
      limit: "100",
    });
  });

  it("replay_events and discard_events: a dry run goes through, a real call asks first", async () => {
    for (const [tool, path] of [
      ["replay_events", "/api/v1/events/replay"],
      ["discard_events", "/api/v1/events/discard"],
    ] as const) {
      const f = ok({ matched: 3 });
      const args = { orgId: org, filter: { reason: "policy:" } };
      const real = await call(tool, args, f);
      expect(real.text).toContain("confirmationRequired");
      expect(f).not.toHaveBeenCalled();
      await call(tool, { ...args, dryRun: true }, f);
      expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe(path);
      expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toMatchObject({
        filter: { reason: "policy:" },
        dryRun: true,
      });
    }
  });
});
