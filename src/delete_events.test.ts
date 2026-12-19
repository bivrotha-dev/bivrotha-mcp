import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

// CS-73: a delete by range counts first with its own dry run and sends the count as `confirm`.
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (args: object, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "delete_events", arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const confirmed = async (args: object, f: typeof fetch) => {
  const first = await call(args, f);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call({ ...args, confirmationToken }, f);
};

describe("delete_events by range (CS-73)", () => {
  it("counts with a dry run, then deletes with confirm=<matched>", async () => {
    const f = vi.fn<typeof fetch>(async (url) =>
      Response.json(
        String(url).includes("dryRun=1") ? { dryRun: true, matched: 42 } : { deleted: 42 },
      ),
    );
    const args = { orgId: "o", from: "2026-01-01T00:00:00Z", to: "2026-01-15T00:00:00Z" };
    await confirmed(args, f);
    const urls = f.mock.calls.map(([u]) => String(u));
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("dryRun=1");
    expect(urls[0]).not.toContain("confirm=");
    expect(urls[1]).toContain("confirm=42");
    expect(urls[1]).not.toContain("dryRun");
    expect(f.mock.calls.every(([, init]) => init?.method === "DELETE")).toBe(true);
  });

  it("one person's events are deleted without the count", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ deleted: 3 }));
    await confirmed({ orgId: "o", subject: "u1" }, f);
    expect(f).toHaveBeenCalledOnce();
    expect(String(f.mock.calls[0]?.[0])).not.toContain("confirm=");
  });

  it("an approval-gated range delete files a request instead of deleting", async () => {
    const f = vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      if (u.includes("dryRun=1")) return Response.json({ dryRun: true, matched: 5 });
      if (u.includes("/config/approvals") && init?.method === "POST")
        return Response.json({ id: "a1", status: "pending" });
      if (u.includes("/config/approvals")) return Response.json([]);
      return Response.json(
        { error: "approval_required", kind: "events", name: "range:*:*:a/b", op: "update" },
        { status: 409 },
      );
    });
    const range = { orgId: "o", from: "2026-01-01T00:00:00Z", to: "2026-01-15T00:00:00Z" };
    const r = await confirmed(range, f);
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({
      approvalRequired: true,
      approvalId: "a1",
    });
  });
});
