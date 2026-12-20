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
const sent = (f: ReturnType<typeof ok>) => {
  const [url, init] = f.mock.calls[0] ?? [];
  return { path: new URL(String(url)).pathname, init: init as RequestInit };
};

describe("preview_identity_rules (EV-82)", () => {
  it("posts the rules and the window without asking for confirmation", async () => {
    const f = ok({ wouldNotMerge: 1 });
    await rpc(
      "preview_identity_rules",
      { priority: ["account_id"], limits: { property_id: 1 }, days: 7 },
      f,
    );
    const { path, init } = sent(f);
    expect(path).toBe("/api/v1/identity/rules/preview");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      priority: ["account_id"],
      limits: { property_id: 1 },
      days: 7,
    });
  });

  it("sends empty limits and no days when they are left out", async () => {
    const f = ok();
    await rpc("preview_identity_rules", { priority: [] }, f);
    expect(JSON.parse(String(sent(f).init.body))).toEqual({ priority: [], limits: {} });
  });
});

describe("reapply_identity_rules (EV-82)", () => {
  it("counts by default, with no confirmation", async () => {
    const f = ok({ wouldNotMerge: 3 });
    await rpc("reapply_identity_rules", { days: 30 }, f);
    const { path, init } = sent(f);
    expect(path).toBe("/api/v1/identity/rules/reapply");
    expect(JSON.parse(String(init.body))).toEqual({ dryRun: true, days: 30 });
  });

  it("a real run waits for the user's confirmation, then starts the job", async () => {
    const f = ok({ jobId: "j1", status: "queued" });
    const args = { dryRun: false, limit: 50 };
    const first = await rpc("reapply_identity_rules", args, f);
    expect(f).not.toHaveBeenCalled();
    const held = JSON.parse(first.result.content[0].text);
    expect(held.confirmationRequired).toBe(true);
    await rpc("reapply_identity_rules", { ...args, confirmationToken: held.confirmationToken }, f);
    expect(JSON.parse(String(sent(f).init.body))).toEqual({ dryRun: false, limit: 50 });
  });

  it("reads a job when given its id", async () => {
    const f = ok({ status: "done" });
    await rpc("reapply_identity_rules", { jobId: "7d0a5a54-3f8e-4a0b-b0c5-2f4f3a1c9e11" }, f);
    const { path, init } = sent(f);
    expect(path).toBe("/api/v1/identity/rules/reapply/7d0a5a54-3f8e-4a0b-b0c5-2f4f3a1c9e11");
    expect(init.method ?? "GET").toBe("GET");
  });
});
