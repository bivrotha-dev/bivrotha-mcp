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
const hit = (f: ReturnType<typeof ok>) => {
  const [url, init] = f.mock.calls[0] ?? [];
  return { url: new URL(String(url)), init: (init ?? {}) as RequestInit };
};

describe("explain and plain-language report tools (AJ-109)", () => {
  it("explain_change posts a saved report and the periods", async () => {
    const f = ok({ change: -4, contributors: [] });
    await rpc(
      "explain_change",
      { reportId: "3f2b8c1e-5d4a-4b7e-9c61-0a1b2c3d4e5f", from: "-7d", to: "today", top: 3 },
      f,
    );
    expect(hit(f).url.pathname).toBe("/api/v1/analytics/explain");
    expect(hit(f).init.method).toBe("POST");
    expect(JSON.parse(String(hit(f).init.body))).toEqual({
      report: "3f2b8c1e-5d4a-4b7e-9c61-0a1b2c3d4e5f",
      from: "-7d",
      to: "today",
      top: 3,
    });
  });

  it("explain_change sends a definition as {definition}", async () => {
    const f = ok();
    const definition = { kind: "series", params: { event: "signup_completed" } };
    await rpc("explain_change", { definition, from: "2026-12-01", to: "2026-12-08" }, f);
    expect(JSON.parse(String(hit(f).init.body)).report).toEqual({ definition });
  });

  it("explain_change needs a report or a definition", async () => {
    const f = ok();
    const out = await rpc("explain_change", { from: "-7d", to: "today" }, f);
    expect(f).not.toHaveBeenCalled();
    expect(JSON.stringify(out)).toContain("give reportId or definition");
  });

  it("draft_report posts kind report with the description", async () => {
    const f = ok({ draft: { id: "d1", kind: "report" }, preview: { state: "ok", rows: 30 } });
    await rpc("draft_report", { description: "weekly signups by country for the last 30 days" }, f);
    expect(hit(f).url.pathname).toBe("/api/v1/assistant/drafts");
    expect(JSON.parse(String(hit(f).init.body))).toEqual({
      orgId: "o",
      kind: "report",
      description: "weekly signups by country for the last 30 days",
    });
  });
});
