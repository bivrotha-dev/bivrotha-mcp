import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ ok: true }));

describe("explanations a person can be shown (MK-98)", () => {
  it("lookup_profile sends explain=display and the locale", async () => {
    const f = ok();
    await call("lookup_profile", { subject: "u7", explain: "display", locale: "es" }, f);
    const q = new URL(String(f.mock.calls[0]?.[0])).searchParams;
    expect(q.get("explain")).toBe("display");
    expect(q.get("locale")).toBe("es");
  });

  it("lookup_profile keeps explain true as 1", async () => {
    const f = ok();
    await call("lookup_profile", { subject: "u7", explain: true }, f);
    const q = new URL(String(f.mock.calls[0]?.[0])).searchParams;
    expect(q.get("explain")).toBe("1");
    expect(q.has("locale")).toBe(false);
  });

  it("recommend passes the locale in the body", async () => {
    const f = ok();
    await call("recommend", { subject: "u7", strategy: "popular", locale: "fr" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/recommend?");
    expect(JSON.parse(String(init?.body))).toMatchObject({ locale: "fr" });
  });

  it("get_explain_templates reads one locale", async () => {
    const f = ok();
    await call("get_explain_templates", { locale: "de" }, f);
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/explain-templates");
    expect(u.searchParams.get("locale")).toBe("de");
  });

  it("set_explain_templates PUTs the templates and the locale", async () => {
    const f = ok();
    const templates = { interest_events: "You {verb} {count} {label} pieces." };
    await call("set_explain_templates", { templates, locale: "en" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/explain-templates");
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ templates, locale: "en" });
  });

  it("delete_explain_templates DELETEs one code", async () => {
    const f = ok();
    await call("delete_explain_templates", { locale: "en", code: "rec.popular" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(init?.method).toBe("DELETE");
    expect(new URL(String(url)).searchParams.get("code")).toBe("rec.popular");
  });

  it("preview_explain_template POSTs the code without the org id in the body", async () => {
    const f = ok();
    await call("preview_explain_template", { code: "interest_events", params: { count: 3 } }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/explain-templates/preview");
    expect(JSON.parse(String(init?.body))).toEqual({
      code: "interest_events",
      params: { count: 3 },
    });
  });
});
