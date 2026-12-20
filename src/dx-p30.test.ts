import { describe, expect, it, vi } from "vitest";
import { PARTIAL } from "./outputs.generated.ts";
import { PROMPTS } from "./prompts.ts";
import {
  annotations,
  type Config,
  handleLine,
  outputSchemaOf,
  parseToolsets,
  TOOLS,
  TOOLSETS,
  unknownToolsets,
  visibleTools,
} from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };
// the tools that read or write the edge are listed only with an edge key (apiKey + propertyId)
const edgeKey = { apiKey: "bvk_test", propertyId: "p1" };
const withEdge: Config = { ...base, ...edgeKey };
const rpc = async (m: string, params: unknown, f?: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params }), {
      ...base,
      ...extra,
      ...(f ? { fetch: f } : {}),
    })) ?? "null",
  );
/** Calls a sensitive tool the way an agent must: ask, then repeat with the token the server issued. */
const confirmed = async (name: string, args: object, f: typeof fetch) => {
  const first = await rpc("tools/call", { name, arguments: args }, f);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return rpc("tools/call", { name, arguments: { ...args, confirmationToken } }, f);
};
const seen = () => {
  const calls: { method: string; path: string; query: Record<string, string>; body?: unknown }[] =
    [];
  const f = vi.fn<typeof fetch>(async (u, init) => {
    const url = new URL(String(u));
    calls.push({
      method: init?.method ?? "GET",
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
    });
    return Response.json({});
  });
  return { calls, f };
};
const ID = "8f0c1f0e-5a43-4f5e-9d34-1a2b3c4d5e6f";

/** The part of JSON Schema the generated and hand-written result schemas use. */
function valid(schema: Record<string, unknown>, v: unknown, at = "$"): string[] {
  const s = schema as {
    type?: string | string[];
    properties?: Record<string, Record<string, unknown>>;
    required?: string[];
    items?: Record<string, unknown>;
    enum?: unknown[];
    const?: unknown;
    anyOf?: Record<string, unknown>[];
    oneOf?: Record<string, unknown>[];
    allOf?: Record<string, unknown>[];
    additionalProperties?: unknown;
  };
  const errs: string[] = [];
  const kind = (x: unknown) =>
    x === null ? "null" : Array.isArray(x) ? "array" : Number.isInteger(x) ? "integer" : typeof x;
  const is = (t: string) =>
    kind(v) === t ||
    (t === "number" && kind(v) === "integer") ||
    (t === "integer" && kind(v) === "integer");
  if (s.type && ![s.type].flat().some(is)) errs.push(`${at}: ${kind(v)} is not ${[s.type].flat()}`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${at}: not in enum`);
  if ("const" in s && v !== s.const) errs.push(`${at}: not ${String(s.const)}`);
  for (const k of ["anyOf", "oneOf"] as const)
    if (s[k] && !s[k].some((a) => valid(a, v, at).length === 0))
      errs.push(`${at}: matches no ${k}`);
  for (const a of s.allOf ?? []) errs.push(...valid(a, v, at));
  if (kind(v) === "object") {
    const o = v as Record<string, unknown>;
    for (const r of s.required ?? []) if (!(r in o)) errs.push(`${at}.${r}: missing`);
    for (const [k, sub] of Object.entries(s.properties ?? {}))
      if (k in o) errs.push(...valid(sub, o[k], `${at}.${k}`));
  }
  if (kind(v) === "array" && s.items)
    for (const [i, x] of (v as unknown[]).entries()) errs.push(...valid(s.items, x, `${at}[${i}]`));
  return errs;
}

describe("DX-75: toolsets", () => {
  it("tags every tool, and core is the five that are always served", () => {
    expect(
      TOOLS.filter((t) => t.toolset && !TOOLSETS.includes(t.toolset)).map((t) => t.name),
    ).toEqual([]);
    expect(TOOLS.filter((t) => !t.toolset).map((t) => t.name)).toEqual([]);
    expect(
      TOOLS.filter((t) => t.toolset === "core")
        .map((t) => t.name)
        .sort(),
    ).toEqual(["doctor", "list_all", "list_orgs", "search_docs", "whoami"]);
  });
  it("serves every tool when no toolset is asked for", () => {
    // the store tools of group mode (MK-97) are served only to a group token
    const own = TOOLS.filter((t) => !t.groupOnly).length;
    expect(visibleTools(withEdge)).toHaveLength(own);
    expect(visibleTools({ ...withEdge, toolsets: [] })).toHaveLength(own);
  });
  it("?toolsets=debug serves core and debug only, under 15 tools", () => {
    const names = visibleTools({ ...base, toolsets: ["debug"] }).map((t) => t.name);
    expect(names.length).toBeLessThan(15);
    expect(names).toEqual(
      expect.arrayContaining([
        "whoami",
        "search_docs",
        "get_request",
        "data_health",
        "debug_traces",
      ]),
    );
    expect(names).not.toContain("put_schema");
    expect(
      visibleTools({ ...base, toolsets: ["debug"] }).every((t) =>
        ["core", "debug"].includes(t.toolset ?? "core"),
      ),
    ).toBe(true);
  });
  it("combines with the allowlist and read-only", () => {
    const names = visibleTools({
      ...base,
      toolsets: ["config"],
      tools: ["whoami", "config_plan", "test_webhook"],
      readOnly: true,
    }).map((t) => t.name);
    expect(names).toEqual(["config_plan", "whoami"]);
  });
  it("parses and checks a list of names", () => {
    expect(parseToolsets(" debug, config ,,")).toEqual(["debug", "config"]);
    expect(parseToolsets(undefined)).toEqual([]);
    expect(unknownToolsets(["debug", "nope", "core"])).toEqual(["nope"]);
  });
  it("tools/list serves what the toolsets allow, and initialize says what is served and what is not", async () => {
    const list = await rpc("tools/list", {}, undefined, { toolsets: ["debug"] });
    expect(list.result.tools.length).toBeLessThan(15);
    const init = await rpc("initialize", {}, undefined, { toolsets: ["debug"] });
    expect(init.result.instructions).toContain("Toolsets served: core, debug.");
    expect(init.result.instructions).toContain("Not served: people, events, config");
    expect((await rpc("initialize", {})).result.instructions).not.toContain("Not served");
  });
  it("a tool of another toolset is refused with the reason", async () => {
    const r = await rpc("tools/call", { name: "put_schema", arguments: {} }, undefined, {
      toolsets: ["debug"],
    });
    expect(r.error.message).toContain("toolsets");
  });
});

describe("DX-75: the new tools call the routes they name", () => {
  const cases: [string, object, string, string, Record<string, string>, unknown?][] = [
    [
      "get_request",
      { requestId: "req_1" },
      "GET",
      "/api/v1/requests",
      { requestId: "req_1", orgId: "o1" },
    ],
    [
      "list_requests",
      { status: "error", source: "edge", since: "2026-12-01T00:00:00Z", limit: 5 },
      "GET",
      "/api/v1/requests",
      { status: "error", source: "edge", since: "2026-12-01T00:00:00Z", limit: "5" },
    ],
    [
      "list_requests",
      { deprecated: true, since: "2026-12-01T00:00:00Z" },
      "GET",
      "/api/v1/requests",
      { deprecated: "1", since: "2026-12-01T00:00:00Z" },
    ],
    ["data_health", { propertyId: ID }, "GET", "/api/v1/data-health", { propertyId: ID }],
    [
      "debug_traces",
      { subject: "u1", limit: 20 },
      "GET",
      "/api/v1/debug/traces",
      { subject: "u1", limit: "20" },
    ],
    ["config_state", {}, "GET", "/api/v1/config/state", { orgId: "o1" }],
    ["experiment_results", { id: ID }, "GET", `/api/v1/experiments/${ID}/results`, { orgId: "o1" }],
    [
      "journey_stats",
      { id: ID, goal: "purchase" },
      "GET",
      `/api/v1/journeys/${ID}/stats`,
      { goal: "purchase" },
    ],
    ["list_connectors", {}, "GET", "/api/v1/connectors", { orgId: "o1" }],
    ["connector_catalog", {}, "GET", "/api/v1/connectors/catalog", { orgId: "o1" }],
    ["list_webhooks", {}, "GET", "/api/v1/webhooks", { orgId: "o1" }],
    [
      "webhook_deliveries",
      { id: ID, limit: 10 },
      "GET",
      `/api/v1/webhooks/${ID}/deliveries`,
      { limit: "10" },
    ],
    [
      "list_dsr",
      { status: "open", overdue: true },
      "GET",
      "/api/v1/dsr",
      { status: "open", overdue: "true" },
    ],
    ["get_dsr", { id: ID }, "GET", `/api/v1/dsr/${ID}`, { orgId: "o1" }],
    ["test_webhook", { id: ID }, "POST", `/api/v1/webhooks/${ID}/test`, { orgId: "o1" }],
    [
      "journey_dry_run",
      { id: ID, subject: { ref: "u1" } },
      "POST",
      `/api/v1/journeys/${ID}/dry-run`,
      { orgId: "o1" },
      { orgId: "o1", subject: { ref: "u1" } },
    ],
    [
      "test_transformation",
      { id: "mask_email", sample: { name: "signup", attributes: { email: "a@b.co" } } },
      "POST",
      "/api/v1/transformations/mask_email/test",
      { orgId: "o1" },
      { event: { name: "signup", attributes: { email: "a@b.co" } } },
    ],
  ];
  for (const [name, args, method, path, query, body] of cases)
    it(`${name}: ${method} ${path}`, async () => {
      const { calls, f } = seen();
      const r = await rpc("tools/call", { name, arguments: args }, f);
      expect(r.result.isError).toBeFalsy();
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({ method, path, query });
      if (body) expect(calls[0]?.body).toEqual(body);
    });

  it("debug_traces keeps only the rows of one event, reading the most the route gives", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({
        traces: [
          { eventId: "e1", stage: "edge" },
          { eventId: "e2", stage: "edge" },
          { eventId: "e1", stage: "store" },
        ],
      }),
    );
    const r = await rpc("tools/call", { name: "debug_traces", arguments: { eventId: "e1" } }, f);
    expect(
      JSON.parse(r.result.content[0].text).traces.map((t: { stage: string }) => t.stage),
    ).toEqual(["edge", "store"]);
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("limit")).toBe("1000");
  });

  it("start_experiment and stop_experiment need the user's confirmation, then post", async () => {
    for (const [name, args, ship] of [
      ["start_experiment", { id: ID }, undefined],
      ["stop_experiment", { id: ID, ship: "b" }, "b"],
    ] as const) {
      const { calls, f } = seen();
      const first = await rpc("tools/call", { name, arguments: args }, f);
      expect(JSON.parse(first.result.content[0].text).confirmationRequired).toBe(true);
      expect(calls).toHaveLength(0);
      await confirmed(name, args, f);
      expect(calls.at(-1)).toMatchObject({
        method: "POST",
        path: `/api/v1/experiments/${ID}/${name.slice(0, -11)}`,
      });
      if (ship) expect(calls.at(-1)?.body).toEqual({ ship });
    }
  });

  it("create_dsr needs confirmation, then files the request with the org in the body", async () => {
    const { calls, f } = seen();
    const args = { kind: "delete", subject: "email:a@b.co" };
    const first = await rpc("tools/call", { name: "create_dsr", arguments: args }, f);
    expect(JSON.parse(first.result.content[0].text).confirmationRequired).toBe(true);
    expect(calls).toHaveLength(0);
    await confirmed("create_dsr", args, f);
    expect(calls.at(-1)).toMatchObject({
      method: "POST",
      path: "/api/v1/dsr",
      body: { kind: "delete", subject: "email:a@b.co", orgId: "o1" },
    });
    const bad = await rpc(
      "tools/call",
      {
        name: "create_dsr",
        arguments: { kind: "erase", subject: "x", confirmationToken: "bvc_x" },
      },
      f,
    );
    expect(bad.result.isError).toBe(true);
  });

  it("config_plan reads state, policy and pending approvals and lists the changes that need approval", async () => {
    const answers: Record<string, unknown> = {
      "/api/v1/config/state": [{ kind: "destinations", name: "crm", digest: "d", locked: true }],
      "/api/v1/config/policy": {
        requireApproval: true,
        sensitiveKinds: ["destinations", "flags.rollout"],
      },
      "/api/v1/config/approvals": { items: [{ id: "ap1", status: "pending" }] },
    };
    const urls: string[] = [];
    const f = vi.fn<typeof fetch>(async (u) => {
      const url = new URL(String(u));
      urls.push(`${url.pathname}?${url.searchParams.get("status") ?? ""}`);
      return Response.json(answers[url.pathname]);
    });
    const r = await rpc(
      "tools/call",
      {
        name: "config_plan",
        arguments: {
          changes: [
            { op: "update", kind: "destinations", name: "crm", fields: { url: "x" } },
            { kind: "flags", name: "f1", fields: { rollout: 50 } },
            { kind: "flags", name: "f2", fields: { description: "d" } },
          ],
        },
      },
      f,
    );
    expect(urls.sort()).toEqual([
      "/api/v1/config/approvals?pending",
      "/api/v1/config/policy?",
      "/api/v1/config/state?",
    ]);
    const out = r.result.structuredContent;
    expect(out.pendingApprovals).toEqual([{ id: "ap1", status: "pending" }]);
    expect(out.needsApproval).toEqual([
      { op: "update", kind: "destinations", name: "crm", field: "destinations" },
      { op: "update", kind: "flags", name: "f1", field: "flags.rollout" },
    ]);
    expect(
      valid(outputSchemaOf(TOOLS.find((t) => t.name === "config_plan") as never), out),
    ).toEqual([]);
    const off = seen();
    off.f.mockImplementation(async (u) =>
      Response.json(
        String(u).includes("/policy") ? { requireApproval: false, sensitiveKinds: ["flags"] } : [],
      ),
    );
    const free = await rpc(
      "tools/call",
      { name: "config_plan", arguments: { changes: [{ kind: "flags", name: "f" }] } },
      off.f,
    );
    expect(free.result.structuredContent.needsApproval).toEqual([]);
  });

  it("search_docs calls the one docs search with no token", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({
        query: "idempotency",
        results: [{ title: "Conventions", url: "https://x/docs/api/conventions" }],
      }),
    );
    const r = await rpc(
      "tools/call",
      { name: "search_docs", arguments: { query: " idempotency ", kind: "section", limit: 3 } },
      f,
      { token: undefined },
    );
    const [u, init] = f.mock.calls[0] ?? [];
    const url = new URL(String(u));
    expect(url.pathname).toBe("/api/v1/docs/search");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "idempotency",
      kind: "section",
      limit: "3",
    });
    expect(JSON.stringify(init)).not.toContain("authorization");
    expect(r.result.structuredContent.results).toHaveLength(1);
    const empty = await rpc("tools/call", { name: "search_docs", arguments: { query: "  " } }, f);
    expect(empty.result.isError).toBe(true);
  });
});

describe("DX-76: typed results", () => {
  it("every tool lists an outputSchema with an object at the root", async () => {
    const r = await rpc("tools/list", {}, undefined, edgeKey);
    expect(r.result.tools).toHaveLength(TOOLS.filter((t) => !t.groupOnly).length);
    for (const t of r.result.tools) expect(t.outputSchema.type, t.name).toBe("object");
  });
  it("a tool that can write also allows the confirmation, approval and dry-run replies", () => {
    const put = TOOLS.find((t) => t.name === "put_schema") as never;
    const anyOf = (outputSchemaOf(put) as { anyOf: object[] }).anyOf;
    expect(anyOf).toHaveLength(4);
    expect(
      valid(outputSchemaOf(put), { confirmationRequired: true, confirmationToken: "bvc_1" }),
    ).toEqual([]);
    expect(
      valid(outputSchemaOf(put), { approvalRequired: true, approvalId: "a", status: "pending" }),
    ).toEqual([]);
    const read = TOOLS.find((t) => t.name === "whoami") as never;
    expect((outputSchemaOf(read) as { anyOf?: unknown }).anyOf).toBeUndefined();
  });
  it("text and structuredContent carry the same value; arrays are wrapped as {items}", async () => {
    const r = await rpc(
      "tools/call",
      { name: "list_properties", arguments: {} },
      vi.fn<typeof fetch>(async () => Response.json([{ id: ID }])),
    );
    expect(JSON.parse(r.result.content[0].text)).toEqual([{ id: ID }]);
    expect(r.result.structuredContent).toEqual({ items: [{ id: ID }] });
    const none = await rpc(
      "tools/call",
      { name: "list_properties", arguments: {} },
      vi.fn<typeof fetch>(async () => new Response(null, { status: 204 })),
    );
    expect(none.result.structuredContent).toEqual({});
  });
  it("the confirmation question is structuredContent too", async () => {
    const r = await rpc("tools/call", { name: "revoke_key", arguments: { id: ID } }, seen().f);
    expect(r.result.structuredContent).toMatchObject({
      confirmationRequired: true,
      tool: "revoke_key",
    });
    const tool = TOOLS.find((t) => t.name === "revoke_key") as never;
    expect(valid(outputSchemaOf(tool), r.result.structuredContent)).toEqual([]);
  });
  const answers: [string, object, unknown][] = [
    ["list_properties", {}, { items: [{ id: ID, name: "web" }], nextCursor: null }],
    ["event_id_from", { namespace: "orders", parts: ["1"] }, undefined],
    ["explain_code", { code: "schema:unknown_schema" }, undefined],
    [
      "whoami",
      {},
      {
        userId: "u",
        email: "a@b.c",
        agent: null,
        readOnly: false,
        sandboxOrgId: null,
        orgs: [],
        grants: [],
        capabilities: {},
      },
    ],
    ["list_all", { path: "/flags", all: true }, { items: [] }],
  ];
  for (const [name, args, body] of answers)
    it(`${name}: structuredContent validates against its outputSchema`, async () => {
      const f = vi.fn<typeof fetch>(async () => Response.json(body ?? {}));
      const r = await rpc("tools/call", { name, arguments: args }, f);
      expect(r.result.isError).toBeFalsy();
      const tool = TOOLS.find((t) => t.name === name) as never;
      expect(valid(outputSchemaOf(tool), r.result.structuredContent)).toEqual([]);
    });
  it("a schema with a required field refuses an answer without it", () => {
    const tool = TOOLS.find((t) => t.name === "event_id_from") as never;
    expect(valid(outputSchemaOf(tool), {})).toEqual(["$.eventId: missing"]);
  });

  it("the hints: destructive only where data is deleted or overwritten, open world, idempotent", () => {
    const hints = (pick: "destructiveHint" | "openWorldHint" | "idempotentHint") =>
      TOOLS.filter((t) => annotations(t)[pick])
        .map((t) => t.name)
        .sort();
    expect(hints("destructiveHint")).toEqual([
      "clear_aspect_override",
      "clear_catalog_vectors",
      "clear_preferences",
      "clear_profile_state_rules",
      "clear_sandbox",
      "clear_test_data",
      "delete_audience",
      "delete_catalog_items",
      "delete_computed_trait",
      "delete_custom_aspect",
      "delete_events",
      "delete_group",
      "delete_identity_relation",
      "delete_preference_definition",
      "delete_profile_fixture",
      "delete_property",
      "delete_pull_source",
      "delete_refund",
      "delete_risk_flag_key",
      "delete_sandbox",
      "delete_source",
      "delete_standing_query",
      "delete_wearer",
      "erase_catalog_owner",
      "erase_group",
      "import_delete",
      "purge_property",
      "put_group",
      "put_groups_batch",
      "rekey_group",
      "remove_from_journey",
      "remove_identity_contact",
      "remove_interest_alias",
      "remove_profile_address",
      "remove_trait",
      "replace_catalog_items",
      "reset_sandbox",
      "retract_event",
      "revoke_key",
      "rotate_destination_secret",
      "rotate_key",
      "rotate_source",
      "unmap_aspect",
      "webhook_rotate_secret",
    ]);
    expect(hints("openWorldHint")).toEqual(
      expect.arrayContaining([
        "create_destination",
        "update_destination",
        "send_test_event",
        "refund_event",
        "test_webhook",
        "create_dsr",
      ]),
    );
    expect(hints("idempotentHint")).toEqual(
      expect.arrayContaining([
        "put_schema",
        "put_schema_settings",
        "set_consent_settings",
        "set_event_policy",
        "set_preferences",
        "set_labels",
        "save_flag",
        "put_group",
        "upsert_catalog_items",
        "update_property",
      ]),
    );
    for (const t of TOOLS.filter((x) => x.access === "read"))
      expect(annotations(t), t.name).toMatchObject({
        destructiveHint: false,
        idempotentHint: false,
      });
  });
});

describe("DX-76: docs as resources", () => {
  const LLMS = [
    "# Bivrotha",
    "",
    "## Start here",
    "- [Quickstart](https://x.test/md/quickstart.md): first event",
    "- [AI agents](https://x.test/md/ai-agents.md): the MCP server",
    "## Reference",
    "- [Conventions](https://x.test/md/api/conventions.md)",
    "- [OpenAPI document](https://x.test/api/v1/openapi.json): not a docs page",
    "- [AI agents again](https://x.test/md/ai-agents.md)",
  ].join("\n");
  const docs = vi.fn<typeof fetch>(async (u) => {
    const p = new URL(String(u)).pathname;
    if (p === "/llms.txt") return new Response(LLMS);
    if (p === "/md/ai-agents.md") return new Response("# AI agents\n\nThe MCP server.\n");
    return new Response("not found\n", { status: 404 });
  });
  it("declares the resources and prompts capabilities", async () => {
    const r = await rpc("initialize", {});
    expect(r.result.capabilities).toMatchObject({ resources: {}, prompts: {} });
  });
  it("lists one resource per docs page of llms.txt, once", async () => {
    const r = await rpc("resources/list", {}, docs);
    expect(r.result.resources).toEqual([
      { uri: "bivrotha://docs/quickstart", name: "Quickstart", mimeType: "text/markdown" },
      { uri: "bivrotha://docs/ai-agents", name: "AI agents", mimeType: "text/markdown" },
      { uri: "bivrotha://docs/api/conventions", name: "Conventions", mimeType: "text/markdown" },
    ]);
    expect(String(docs.mock.calls[0]?.[0])).toBe("http://a/llms.txt");
  });
  it("lists the template", async () => {
    const r = await rpc("resources/templates/list", {});
    expect(r.result.resourceTemplates).toEqual([
      expect.objectContaining({ uriTemplate: "bivrotha://docs/{slug}", mimeType: "text/markdown" }),
    ]);
  });
  it("reads a page as Markdown from /md/<slug>.md", async () => {
    const r = await rpc("resources/read", { uri: "bivrotha://docs/ai-agents" }, docs);
    expect(r.result.contents).toEqual([
      {
        uri: "bivrotha://docs/ai-agents",
        mimeType: "text/markdown",
        text: "# AI agents\n\nThe MCP server.\n",
      },
    ]);
    expect(String(docs.mock.calls.at(-1)?.[0])).toBe("http://a/md/ai-agents.md");
  });
  it("refuses a uri that is not a docs slug, and says when a page does not exist", async () => {
    for (const uri of [
      "bivrotha://docs/../etc/passwd",
      "bivrotha://docs/A_b",
      "bivrotha://docs//x",
      "bivrotha://docs/",
      "file:///etc/passwd",
      "https://x.test/md/a.md",
    ]) {
      const before = docs.mock.calls.length;
      const r = await rpc("resources/read", { uri }, docs);
      expect(r.error.code, uri).toBe(-32602);
      expect(docs.mock.calls.length, uri).toBe(before);
    }
    const missing = await rpc("resources/read", { uri: "bivrotha://docs/nope" }, docs);
    expect(missing.error.code).toBe(-32002);
    expect((await rpc("resources/read", {}, docs)).error.code).toBe(-32602);
  });
  it("reports an unreachable docs host as an error, not an empty list", async () => {
    const down = vi.fn<typeof fetch>(async () => new Response("", { status: 503 }));
    expect((await rpc("resources/list", {}, down)).error.message).toContain("503");
  });
});

describe("DX-76: prompts", () => {
  it("lists the six prompts with their arguments, none named after a vendor", async () => {
    const r = await rpc("prompts/list", {});
    expect(r.result.prompts.map((p: { name: string }) => p.name)).toEqual([
      "integrate_web_app",
      "integrate_server",
      "debug_missing_event",
      "build_audience",
      "review_consent_setup",
      "rotate_key_safely",
    ]);
    const args = (n: string) =>
      r.result.prompts.find((p: { name: string }) => p.name === n).arguments;
    expect(args("integrate_web_app")).toEqual([
      expect.objectContaining({ name: "framework", required: true }),
    ]);
    expect(args("debug_missing_event").map((a: { name: string }) => a.name)).toEqual([
      "eventId",
      "eventName",
      "subject",
    ]);
    expect(args("review_consent_setup")).toEqual([]);
  });
  it("debug_missing_event walks doctor, recent_events, event_fate, explain_event and get_request", async () => {
    const r = await rpc("prompts/get", { name: "debug_missing_event", arguments: { eventId: ID } });
    const text: string = r.result.messages[0].content.text;
    expect(r.result.messages[0].role).toBe("user");
    expect(text).toContain(ID);
    const order = ["doctor", "recent_events", "event_fate", "explain_event", "get_request"].map(
      (n) => text.indexOf(n),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("puts an argument into the text, and asks for a missing required one", async () => {
    const r = await rpc("prompts/get", {
      name: "integrate_web_app",
      arguments: { framework: "svelte" },
    });
    expect(r.result.messages[0].content.text).toContain("svelte");
    expect(
      (await rpc("prompts/get", { name: "integrate_web_app", arguments: {} })).error.code,
    ).toBe(-32602);
    expect(
      (await rpc("prompts/get", { name: "rotate_key_safely", arguments: { keyId: " " } })).error
        .message,
    ).toContain("keyId");
    expect((await rpc("prompts/get", { name: "nope" })).error.message).toContain("Unknown prompt");
    expect(
      (await rpc("prompts/get", { name: "review_consent_setup" })).result.messages,
    ).toHaveLength(1);
  });
  it("every tool a prompt names exists", () => {
    const names = new Set(TOOLS.map((t) => t.name));
    const arg = Object.fromEntries(PROMPTS.flatMap((p) => p.arguments.map((a) => [a.name, "x"])));
    for (const p of PROMPTS) {
      const text = p.render(arg);
      const used = [...text.matchAll(/\b([a-z]+(?:_[a-z]+)+)\b/g)].map((m) => m[1] as string);
      const toolish = used.filter(
        (n) =>
          !["bvp_", "bvk_"].includes(n) &&
          TOOLS.some((t) => t.name === n) === false &&
          /^(list|get|set|create|update|put|send|debug|explain|recent|event|rotate|revoke|draft|preview|consent|resolve|test|register|search|verify|whoami|doctor)_/.test(
            n,
          ),
      );
      expect(
        toolish.filter((n) => !names.has(n)),
        p.name,
      ).toEqual([]);
    }
  });
});

describe("DX-76: the generated result schemas", () => {
  it("every tool names its operation or has its own schema; a generated file knows no other tool", async () => {
    expect(TOOLS.filter((t) => !t.op && !t.output).map((t) => t.name)).toEqual([]);
    const { OUTPUTS } = await import("./outputs.generated.ts");
    const names = new Set(TOOLS.map((t) => t.name));
    expect(Object.keys(OUTPUTS).filter((n) => !names.has(n))).toEqual([]);
    // a tool with its own schema is not generated
    expect(TOOLS.filter((t) => t.output && t.name in OUTPUTS).map((t) => t.name)).toEqual([]);
    // the management operations are written by app/src/server/openapi/mcp-outputs.test.ts
    if (!PARTIAL)
      expect(TOOLS.filter((t) => t.op && !(t.name in OUTPUTS)).map((t) => t.name)).toEqual([]);
  });
});
