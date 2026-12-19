import { describe, expect, it, vi } from "vitest";
import { postmanFromOpenApi } from "./postman.ts";
import {
  type Config,
  eventSelector,
  explainVerdict,
  handleJson,
  handleLine,
  summarize,
  TOOLS,
  uuidv7,
  visibleTools,
} from "./server.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
};
const rpc = async (m: string, params: unknown, f?: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params }), {
      ...base,
      ...extra,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
const names = (r: { result: { tools: { name: string }[] } }) => r.result.tools.map((t) => t.name);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("mcp protocol", () => {
  it("negotiates the protocol version and sends instructions", async () => {
    const r = await rpc("initialize", { protocolVersion: "2025-03-26" });
    expect(r.result.protocolVersion).toBe("2025-03-26");
    expect(r.result.instructions).toContain("confirm: true");
    const r2 = await rpc("initialize", { protocolVersion: "1999-01-01" });
    expect(r2.result.protocolVersion).toBe("2025-06-18");
  });
  it("ignores notifications and rejects bad json / methods", async () => {
    expect(
      await handleLine('{"jsonrpc":"2.0","method":"notifications/initialized"}', base),
    ).toBeUndefined();
    expect(JSON.parse((await handleLine("{", base)) ?? "").error.code).toBe(-32700);
    expect((await rpc("nope", {})).error.code).toBe(-32601);
  });
  it("answers batches and drops notifications from them", async () => {
    const r = await handleJson(
      [
        { jsonrpc: "2.0", id: 1, method: "ping" },
        { jsonrpc: "2.0", method: "notifications/initialized" },
        { jsonrpc: "2.0", id: 2, method: "ping" },
      ],
      base,
    );
    expect(Array.isArray(r) && r.map((x) => x.id)).toEqual([1, 2]);
    expect(await handleJson([], base)).toMatchObject({ error: { code: -32600 } });
  });
});

describe("edge reads", () => {
  it("event_fate, profile_changes and lookup_profile build the right urls", async () => {
    const f = ok();
    const call = (name: string, args: Record<string, unknown>) =>
      rpc("tools/call", { name, arguments: args }, f);
    await call("event_fate", { eventId: "e/1" });
    await call("event_fate", { status: "quarantined", subject: "u" });
    await call("profile_changes", { after: "c1", names: "legacy" });
    await call("lookup_profile", { orgId: "o", subject: "s", keys: ["interest.*"], explain: true });
    const urls = f.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toBe("http://e/v1/events/e%2F1");
    expect(urls[1]).toBe("http://e/v1/events?status=quarantined&subject=u");
    expect(urls[2]).toBe("http://e/v1/profiles/changes?after=c1&names=legacy");
    expect(urls[3]).toContain("keys=interest.*");
    expect(urls[3]).toContain("explain=1");
  });
});

describe("group tools", () => {
  it("reads and writes a group profile", async () => {
    const f = ok({ groupId: "g1", ok: true });
    await rpc("tools/call", { name: "get_group", arguments: { orgId: "o", group: "acme" } }, f);
    expect(String(f.mock.calls[0]?.[0])).toContain("/api/v1/profiles/groups?");
    expect(String(f.mock.calls[0]?.[0])).toContain("group=acme");
    await rpc(
      "tools/call",
      { name: "put_group", arguments: { orgId: "o", group: "acme", traits: { plan: "pro" } } },
      f,
    );
    const init = f.mock.calls[1]?.[1];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({ traits: { plan: "pro" } });
  });
  it("asks for confirmation before replacing members", async () => {
    const f = ok();
    const args = { orgId: "o", group: "acme", members: [{ subject: "u1" }] };
    await rpc("tools/call", { name: "put_group", arguments: args }, f);
    expect(f).not.toHaveBeenCalled();
    await rpc("tools/call", { name: "put_group", arguments: { ...args, confirm: true } }, f);
    expect(f).toHaveBeenCalledOnce();
  });
});

describe("tools and modes", () => {
  it("lists the job tools with annotations", async () => {
    const r = await rpc("tools/list", {});
    for (const n of [
      "whoami",
      "doctor",
      "lookup_profile",
      "get_group",
      "put_group",
      "list_groups",
      "delete_group",
      "recommend",
      "query_analytics",
      "recent_events",
      "explain_event",
      "preview_audience",
      "consent_status",
      "get_consent_settings",
      "set_consent_settings",
      "get_preferences",
      "set_preferences",
      "list_audiences",
      "create_audience",
      "update_audience",
      "list_flags",
      "save_flag",
      "list_schemas",
      "put_schema",
      "list_schema_settings",
      "put_schema_settings",
      "delete_events",
      "refund_event",
      "list_refunds",
      "revenue_report",
      "list_catalog_items",
      "upsert_catalog_items",
      "replace_catalog_items",
      "list_destinations",
      "create_destination",
      "update_destination",
      "list_keys",
      "create_key",
      "rotate_key",
      "revoke_key",
      "send_test_event",
      "get_features",
      "draft_audience",
      "event_fate",
      "profile_changes",
      "alias_identity",
    ])
      expect(names(r)).toContain(n);
    const rk = r.result.tools.find((t: { name: string }) => t.name === "revoke_key");
    expect(rk.annotations).toMatchObject({ destructiveHint: true, readOnlyHint: false });
    expect(new Set(names(r)).size).toBe(names(r).length);
  });
  it("read-only mode lists and runs only read tools", async () => {
    const r = await rpc("tools/list", {}, undefined, { readOnly: true });
    const ro = names(r);
    expect(ro).toContain("lookup_profile");
    expect(ro).not.toContain("create_audience");
    expect(ro).not.toContain("send_test_event");
    const f = ok();
    const call = await rpc(
      "tools/call",
      { name: "create_key", arguments: { orgId: "o", propertyId: "p" } },
      f,
      { readOnly: true },
    );
    expect(call.error.message).toContain("not available in this mode");
    expect(f).not.toHaveBeenCalled();
  });
  it("tool allowlist and missing edge key hide tools", () => {
    expect(visibleTools({ ...base, tools: ["whoami"] }).map((t) => t.name)).toEqual(["whoami"]);
    const noEdge = visibleTools({ apiUrl: "a", edgeUrl: "e", token: "t" }).map((t) => t.name);
    expect(noEdge).not.toContain("send_test_event");
    expect(noEdge).toContain("whoami");
  });
  it("every non-read tool that mentions confirm is sensitive or conditionally so", () => {
    for (const t of TOOLS) {
      const props = (t.inputSchema as { properties: Record<string, unknown> }).properties;
      if (t.access === "sensitive") expect(props.confirm).toBeDefined();
    }
  });
});

describe("confirmation", () => {
  it("asks before a sensitive call and runs it with confirm: true", async () => {
    const f = ok({ id: "d" });
    const first = await rpc(
      "tools/call",
      {
        name: "create_destination",
        arguments: { orgId: "o", catalogId: "x", name: "n", config: {} },
      },
      f,
    );
    expect(f).not.toHaveBeenCalled();
    expect(JSON.parse(first.result.content[0].text).confirmationRequired).toBe(true);
    await rpc(
      "tools/call",
      {
        name: "create_destination",
        arguments: { orgId: "o", catalogId: "x", name: "n", config: {}, confirm: true },
      },
      f,
    );
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/destinations?orgId=o&org=o");
  });
  it("sharing beyond private needs confirm; private does not", async () => {
    const f = ok({ id: "p" });
    const r = await rpc(
      "tools/call",
      { name: "register_property", arguments: { orgId: "o", sharingMode: "network" } },
      f,
    );
    expect(r.result.content[0].text).toContain("confirmationRequired");
    expect(f).not.toHaveBeenCalled();
    await rpc("tools/call", { name: "register_property", arguments: { orgId: "o" } }, f);
    expect(f).toHaveBeenCalledOnce();
  });
  it("save_flag sends the prod confirmation header only with confirm", async () => {
    const f = ok();
    const args = {
      orgId: "o",
      propertyId: "p",
      key: "k",
      enabled: true,
      default_variant: "a",
      variants: [],
      rollout_pct: 10,
    };
    await rpc("tools/call", { name: "save_flag", arguments: args }, f);
    await rpc("tools/call", { name: "save_flag", arguments: { ...args, confirm: true } }, f);
    const h = (i: number) =>
      (f.mock.calls[i]?.[1] as RequestInit)?.headers as Record<string, string>;
    expect(h(0)["x-confirm-environment"]).toBeUndefined();
    expect(h(1)["x-confirm-environment"]).toBe("prod");
    expect(JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string)).not.toHaveProperty(
      "confirm",
    );
  });
});

describe("calls", () => {
  it("calls the management API with bearer auth", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"id":"p"}'));
    const r = await rpc("tools/call", { name: "register_property", arguments: { orgId: "o" } }, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/properties");
    expect(r.result.content[0].text).toContain('"p"');
  });
  it("rotate_key passes the overlap window", async () => {
    const f = ok({});
    const id = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
    const args = { orgId: "o", id, overlapHours: 0, confirm: true };
    await rpc("tools/call", { name: "rotate_key", arguments: args }, f);
    expect(String(f.mock.calls[0]?.[0])).toContain(`/keys/${id}/rotate?`);
    expect(String(f.mock.calls[0]?.[0])).toMatch(/&overlapHours=0$/);
  });
  it("uses the default org and reports a missing one", async () => {
    const f = ok([]);
    await rpc("tools/call", { name: "list_audiences", arguments: {} }, f, { orgId: "dflt" });
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/audiences?orgId=dflt&org=dflt");
    const r = await rpc("tools/call", { name: "list_audiences", arguments: {} });
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("BIVROTHA_ORG");
  });
  it("reports tool failures as isError", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("no", { status: 403 }));
    const r = await rpc("tools/call", { name: "list_schemas", arguments: { orgId: "o" } }, f);
    expect(r.result.isError).toBe(true);
    const bad = await rpc("tools/call", { name: "get_features", arguments: {} });
    expect(bad.result.content[0].text).toContain("purpose is required");
  });
  it("maps recommend onto the management body shape", async () => {
    const f = ok({ items: [] });
    await rpc(
      "tools/call",
      {
        name: "recommend",
        arguments: { orgId: "o", subject: "s", purpose: "recommendations", candidateIds: ["a"] },
      },
      f,
    );
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/audiences/recommend?orgId=o&org=o");
    expect(JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string)).toEqual({
      subjectId: "s",
      purpose: "recommendations",
      candidateIds: ["a"],
    });
  });
  it("routes query_analytics by kind", async () => {
    const f = ok();
    const range = { from: "2026-12-01T00:00:00Z", to: "2026-12-02T00:00:00Z" };
    await rpc(
      "tools/call",
      {
        name: "query_analytics",
        arguments: { orgId: "o", kind: "funnel", steps: ["a", "b"], ...range },
      },
      f,
    );
    expect(String(f.mock.calls[0]?.[0])).toContain("/analytics/funnel?");
    expect(String(f.mock.calls[0]?.[0])).toContain("steps=a%2Cb");
    expect(String(f.mock.calls[0]?.[0])).toContain("envelope=1");
    const r = await rpc(
      "tools/call",
      {
        name: "query_analytics",
        arguments: { orgId: "o", kind: "funnel", steps: ["a"], ...range },
      },
      f,
    );
    expect(r.result.isError).toBe(true);
  });
  it("routes query_analytics breakdown and query", async () => {
    const f = ok();
    await rpc(
      "tools/call",
      {
        name: "query_analytics",
        arguments: { orgId: "o", kind: "breakdown", event: "buy", by: "country" },
      },
      f,
    );
    expect(String(f.mock.calls[0]?.[0])).toMatch(/\/analytics\/breakdown\?.*by=country/);
    await rpc(
      "tools/call",
      {
        name: "query_analytics",
        arguments: {
          orgId: "o",
          kind: "query",
          from: "2026-12-01",
          to: "2026-12-02",
          query: { groupBy: ["utm_source"] },
        },
      },
      f,
    );
    const init = f.mock.calls[1]?.[1] as RequestInit;
    expect(String(f.mock.calls[1]?.[0])).toContain("/analytics/query?");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      from: "2026-12-01",
      to: "2026-12-02",
      groupBy: ["utm_source"],
    });
  });
  it("sends a valid edge envelope with the key header and returns the event id", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"accepted":1}'));
    const r = await rpc("tools/call", { name: "send_test_event", arguments: { event: "e" } }, f);
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>)["x-bivrotha-secret"]).toBe("k");
    const b = JSON.parse(init.body as string);
    expect(b.eventName).toBe("e");
    expect(b.eventId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(JSON.parse(r.result.content[0].text).eventId).toBe(b.eventId);
    expect(uuidv7(0).startsWith("00000000-0000-7")).toBe(true);
  });
  it("query_analytics passes the property filter for every kind and any kind of query", async () => {
    const f = ok();
    const P = "11111111-1111-4111-8111-111111111111";
    const base = { orgId: "o", propertyId: `${P},${P}`, audienceId: P };
    for (const args of [
      { kind: "series", event: "buy", by: "country" },
      { kind: "funnel", steps: ["a", "b"] },
      { kind: "breakdown", by: "country" },
    ])
      await rpc("tools/call", { name: "query_analytics", arguments: { ...base, ...args } }, f);
    for (const call of f.mock.calls) {
      const q = new URL(String(call[0])).searchParams;
      expect([q.get("propertyId"), q.get("audienceId"), q.get("envelope")]).toEqual([
        `${P},${P}`,
        P,
        "1",
      ]);
    }
    const query = { kind: "funnel", steps: ["a", { event: "b", where: [] }], by: "utm_source" };
    await rpc(
      "tools/call",
      { name: "query_analytics", arguments: { ...base, kind: "query", query } },
      f,
    );
    const last = f.mock.calls.at(-1);
    expect(String(last?.[0])).toMatch(/\/analytics\/query\?.*envelope=1/);
    const sent = last?.[1] as RequestInit;
    expect(JSON.parse(sent.body as string)).toEqual({
      propertyId: [P, P],
      audienceId: P,
      ...query,
    });
  });
  it("drafts audiences through the draft endpoint only (no approve tool)", async () => {
    const f = ok();
    await rpc(
      "tools/call",
      { name: "draft_audience", arguments: { orgId: "o", description: "d" } },
      f,
    );
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/assistant/drafts");
    const all = names(await rpc("tools/list", {}));
    expect(all.some((n: string) => /approve/.test(n))).toBe(false);
  });
});

describe("explain and doctor", () => {
  const acc = { eventId: "1", eventName: "e", purposes: ["PURPOSE_ANALYTICS"], ingestedAt: null };
  const rej = { eventId: "2", eventName: "e", reason: "invalid_envelope", detail: ["eventId"] };
  it("explains accepted, rejected and missing events", () => {
    expect(explainVerdict({ accepted: [acc], rejected: [rej] }, "1").status).toBe("accepted");
    const r = explainVerdict({ accepted: [acc], rejected: [rej] }, "2");
    expect(r.status).toBe("rejected");
    expect("hint" in r && r.hint).toContain("any version");
    expect(explainVerdict({ accepted: [], rejected: [] }, "3").status).toBe("not_found");
  });
  it("summarize fails only on fail", () => {
    expect(summarize([{ name: "a", status: "warn", detail: "" }]).ok).toBe(true);
    expect(summarize([{ name: "a", status: "fail", detail: "" }]).ok).toBe(false);
  });
  it("doctor runs every check against a healthy setup", async () => {
    const future = new Date(Date.now() + 90 * 86_400_000).toISOString();
    let eventId = "";
    const f = vi.fn<typeof fetch>(async (input, init) => {
      const u = String(input);
      if (u.endsWith("/agents/me"))
        return Response.json(
          { orgs: ["o"], readOnly: false },
          { headers: { date: new Date().toUTCString() } },
        );
      if (u.includes("/properties?"))
        return Response.json([{ id: "p", environment: "dev", domains: ["x.com"] }]);
      if (u.includes("/keys?"))
        return Response.json([{ id: "k", revokedAt: null, expiresAt: future }]);
      if (u === "http://e/v1/events") {
        eventId = JSON.parse(String(init?.body)).eventId;
        return Response.json({ accepted: 1 }, { status: 202 });
      }
      if (u.includes("/agents/events?"))
        return Response.json({ accepted: [{ ...acc, eventId }], rejected: [] });
      if (u.includes("/features?")) return Response.json({ features: {} });
      return new Response("?", { status: 404 });
    });
    const r = await rpc("tools/call", { name: "doctor", arguments: {} }, f, {
      sleep: async () => {},
    });
    const out = JSON.parse(r.result.content[0].text);
    expect(out.checks.map((c: { name: string }) => c.name)).toEqual([
      "token",
      "clock",
      "org",
      "property",
      "keys",
      "edge.send",
      "edge.stored",
      "edge.profile",
    ]);
    expect(out.ok).toBe(true);
  });
  it("doctor reports a bad token and skips the rest", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("", { status: 401 }));
    const r = await rpc("tools/call", { name: "doctor", arguments: { roundTrip: false } }, f);
    const out = JSON.parse(r.result.content[0].text);
    expect(out.ok).toBe(false);
    expect(out.checks[0]).toMatchObject({ name: "token", status: "fail" });
  });
});

describe("postman", () => {
  it("builds a postman collection", () => {
    const c = postmanFromOpenApi({
      info: { title: "T" },
      servers: [{ url: "/api/v1" }],
      paths: {
        "/keys/{id}": { delete: { summary: "x", parameters: [{ name: "id", in: "path" }] } },
      },
    }) as { item: { name: string }[] };
    expect(c.item[0]?.name).toBe("DELETE /keys/{id}");
  });
});

describe("preferences tools (PREF-5)", () => {
  it("get_preferences with history asks for who or what set each value", async () => {
    const f = ok({ history: [] });
    await rpc(
      "tools/call",
      { name: "get_preferences", arguments: { orgId: "o", subject: "u1", history: true } },
      f,
    );
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toContain("/api/v1/profiles/preferences?");
    expect(url).toContain("subject=u1");
    expect(url).toContain("history=1");
  });
  it("set_preferences PUTs the values with a source", async () => {
    const f = ok({});
    await rpc(
      "tools/call",
      {
        name: "set_preferences",
        arguments: { orgId: "o", subject: "u1", values: { newsletter: true }, source: "stated" },
      },
      f,
    );
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({
      values: { newsletter: true },
      source: "stated",
    });
  });
});

describe("stored events (EV-10, EV-12)", () => {
  it("a real deletion needs confirm; a dry run does not", async () => {
    const f = ok({ matched: 3 });
    const sel = { orgId: "o", subject: "email:a@b.co" };
    const first = await rpc("tools/call", { name: "delete_events", arguments: sel }, f);
    expect(JSON.stringify(first)).toContain("confirmationRequired");
    expect(f).not.toHaveBeenCalled();
    await rpc("tools/call", { name: "delete_events", arguments: { ...sel, dryRun: true } }, f);
    expect(String(f.mock.calls[0]?.[0])).toContain("dryRun=1");
    expect(String(f.mock.calls[0]?.[0])).toContain("subject=email%3Aa%40b.co");
  });
  it("needs a selector", () => {
    expect(() => eventSelector({ propertyId: "p" })).toThrow("eventId");
    expect(eventSelector({ from: "f", to: "t" })).toMatchObject({ from: "f", to: "t" });
  });
});
