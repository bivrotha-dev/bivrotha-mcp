import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

// AJ-20 to AJ-24, AJ-31: versions, rollback, overlap, history, explain and templates.
const UUID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
const OTHER = "9f2d2e1f-9054-4e6f-8b68-1e808e8e5c9b";
const cfg = (fetch: typeof globalThis.fetch): Config => ({
  apiUrl: "http://aj-p7",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "00000000-0000-4000-8000-000000000001",
  fetch,
});
const call = async (c: Config, name: string, args: object) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      c,
    )) ?? "null",
  );
const seen = async (name: string, args: object, body: unknown = {}) => {
  const f = vi.fn<typeof fetch>(async () => Response.json(body));
  const r = await call(cfg(f), name, args);
  const [url, init] = f.mock.calls[0] ?? [];
  return { url: String(url), init, r };
};

describe("audience management tools", () => {
  it("are all registered", () => {
    for (const n of [
      "list_audience_versions",
      "rollback_audience",
      "audience_overlap",
      "audience_history",
      "explain_audience_membership",
      "list_audience_templates",
      "audience_from_template",
      "delete_audience",
    ])
      expect(
        TOOLS.some((t) => t.name === n),
        n,
      ).toBe(true);
  });

  it("update_audience sends a PATCH with only the fields given", async () => {
    const { init } = await seen("update_audience", { id: UUID, name: "New" });
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ name: "New" });
  });

  it("lists versions, with a diff", async () => {
    const { url } = await seen("list_audience_versions", { id: UUID, diff: "1,3" });
    expect(url).toMatch(new RegExp(`/audiences/${UUID}/versions\\?.*diff=1%2C3`));
  });

  it("rolls back through activate", async () => {
    const { url, init } = await seen("rollback_audience", { id: UUID, version: 2, emit: "none" });
    expect(url).toContain(`/audiences/${UUID}/versions/2/activate`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ emit: "none" });
  });

  it("compares audiences", async () => {
    const { url, init } = await seen("audience_overlap", { ids: [UUID, OTHER] });
    expect(url).toContain("/audiences/overlap");
    expect(JSON.parse(String(init?.body))).toEqual({ ids: [UUID, OTHER] });
  });

  it("history returns the history array and sends the window", async () => {
    const { url, r } = await seen(
      "audience_history",
      { id: UUID, from: "2025-01-01", to: "2025-02-01" },
      { history: [{ day: "2025-01-01" }] },
    );
    expect(url).toMatch(/from=2025-01-01/);
    expect(JSON.parse(r.result.content[0].text)).toEqual([{ day: "2025-01-01" }]);
  });

  it("explains membership with explain=1", async () => {
    const { url } = await seen("explain_audience_membership", { id: UUID, subject: "u 1" });
    expect(url).toContain(`/audiences/${UUID}/members/u%201`);
    expect(url).toContain("explain=1");
  });

  it("builds from a template", async () => {
    const { url, init } = await seen("audience_from_template", {
      templateId: "slipping_away",
      params: { keyEvent: "login" },
      name: "Slipping",
      save: true,
    });
    expect(url).toContain("/audiences/templates/slipping_away");
    expect(JSON.parse(String(init?.body))).toEqual({
      params: { keyEvent: "login" },
      name: "Slipping",
      save: true,
    });
  });

  it("delete_audience previews with dryRun and asks for the force flag", async () => {
    const f = vi.fn<typeof fetch>(async (u) =>
      String(u).includes("/agents/me")
        ? Response.json({ capabilities: { dryRun: true } })
        : Response.json(
            { wouldDelete: true, usedBy: [], blocked: false },
            { headers: { "preference-applied": "dry-run" } },
          ),
    );
    const r = await call(cfg(f), "delete_audience", { id: UUID, force: true, dryRun: true });
    const [url, init] =
      f.mock.calls
        .map(([u, i]) => [String(u), i] as const)
        .filter(([, i]) => i?.method === "DELETE")[0] ?? [];
    expect(url).toMatch(new RegExp(`/audiences/${UUID}\\?.*dryRun=1`));
    expect(url).toContain("force=1");
    expect(init?.method).toBe("DELETE");
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ wouldDelete: true, usedBy: [] });
  });

  it("list_audience_templates sends vertical", async () => {
    const { url } = await seen("list_audience_templates", { vertical: "saas" }, { templates: [] });
    expect(url).toContain("vertical=saas");
  });
});
