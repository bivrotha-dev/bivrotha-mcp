// The import-run tools of EV-96: import_create, import_get, import_list, import_cancel, import_resume.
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
const run = "0f6c1a52-3b7e-4c2d-9a41-8d5e7f90a1b2";
const mapping = { eventName: "order", subjectColumn: "c", purposes: ["analytics"] };

describe("import-run tools", () => {
  it("import_create: a dry run goes to POST /imports, a real run asks first", async () => {
    const args = {
      orgId: org,
      propertyId: org,
      mode: "url",
      sourceUrl: "https://f.example/a.csv",
      format: "csv",
      mapping,
    };
    const f = ok({ id: run });
    expect((await call("import_create", args, f)).text).toContain("confirmationRequired");
    expect(f).not.toHaveBeenCalled();
    await call("import_create", { ...args, dryRun: true }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect([u.pathname, f.mock.calls[0]?.[1]?.method]).toEqual(["/api/v1/imports", "POST"]);
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toMatchObject({
      mode: "url",
      format: "csv",
      sourceUrl: "https://f.example/a.csv",
      mapping,
      dryRun: true,
    });
    // the url form, with no mode: the service infers it
    await call(
      "import_create",
      {
        orgId: org,
        propertyId: org,
        url: "https://f.example/a.csv",
        format: "csv",
        mapping,
        dryRun: true,
      },
      f,
    );
    const sent = JSON.parse(String(f.mock.calls[1]?.[1]?.body));
    expect(sent).toMatchObject({ url: "https://f.example/a.csv" });
    expect(sent.mode).toBeUndefined();
  });

  it("import_get and import_list read the run routes", async () => {
    const f = ok({ id: run, data: [] });
    await call("import_get", { orgId: org, id: run }, f);
    await call("import_list", { orgId: org, status: "failed", limit: 5 }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe(`/api/v1/imports/${run}`);
    const q = new URL(String(f.mock.calls[1]?.[0]));
    expect([q.pathname, q.searchParams.get("status"), q.searchParams.get("limit")]).toEqual([
      "/api/v1/imports",
      "failed",
      "5",
    ]);
  });

  it("import_cancel asks first; import_resume posts", async () => {
    const f = ok({});
    expect((await call("import_cancel", { orgId: org, id: run }, f)).text).toContain(
      "confirmationRequired",
    );
    expect(f).not.toHaveBeenCalled();
    await call("import_resume", { orgId: org, id: run }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe(`/api/v1/imports/${run}/resume`);
  });

  it("import_delete (EV-97): a dry run counts, the real undo names the count and refuses a changed one", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ matched: 7, dryRun: true }));
    await call("import_delete", { orgId: org, id: run, dryRun: true }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect([u.pathname, u.searchParams.get("dryRun"), f.mock.calls[0]?.[1]?.method]).toEqual([
      `/api/v1/imports/${run}`,
      "1",
      "DELETE",
    ]);
    const ask = await call("import_delete", { orgId: org, id: run, matched: 7 }, f);
    expect(ask.text).toContain("confirmationRequired");
    expect(ask.text).toContain("the 7 events it stored");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("delete_events takes importId alone as a selector", async () => {
    const f = ok({ matched: 3 });
    await call("delete_events", { orgId: org, importId: run, dryRun: true }, f);
    // an importId goes through POST /events/delete with the other body selectors (EV-102, EV-103)
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe("/api/v1/events/delete");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toMatchObject({
      importId: run,
      dryRun: true,
    });
  });

  it("the analytics tool passes source to the series route", async () => {
    const f = ok({ rows: [] });
    await call("query_analytics", { orgId: org, kind: "series", event: "buy", source: "live" }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("source")).toBe("live");
  });
});
