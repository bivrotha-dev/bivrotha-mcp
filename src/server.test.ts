import { describe, expect, it, vi } from "vitest";
import { postmanFromOpenApi } from "./postman.ts";
import {
  type Config,
  canonicalHash,
  canonicalJson,
  eventSelector,
  explainVerdict,
  HttpError,
  handleJson,
  handleLine,
  sha256Hex,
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
/** Calls a sensitive tool the way an agent must: ask, then repeat with the token the server issued. */
const confirmed = async (
  name: string,
  args: object,
  f?: typeof fetch,
  extra: Partial<Config> = {},
) => {
  const first = await rpc("tools/call", { name, arguments: args }, f, extra);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return rpc("tools/call", { name, arguments: { ...args, confirmationToken } }, f, extra);
};
const names = (r: { result: { tools: { name: string }[] } }) => r.result.tools.map((t) => t.name);
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));

describe("mcp protocol", () => {
  it("negotiates the protocol version and sends instructions", async () => {
    const r = await rpc("initialize", { protocolVersion: "2025-03-26" });
    expect(r.result.protocolVersion).toBe("2025-03-26");
    expect(r.result.instructions).toContain("confirmationToken");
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
    await confirmed("put_group", args, f);
    expect(f).toHaveBeenCalledOnce();
  });
});

describe("tools and modes", () => {
  it("lists the job tools with annotations", async () => {
    const r = await rpc("tools/list", {});
    for (const n of [
      "whoami",
      "doctor",
      "get_readiness",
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
      // a tool with a `preview` is confirmed by token (DX-P30), the rest by `confirm`
      if (t.access === "sensitive") expect(props.confirm ?? t.preview, t.name).toBeDefined();
    }
  });
});

describe("confirmation", () => {
  const ID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
  const OTHER = "9f2d2e1f-9054-4e6f-8b68-1e8f1e8e5c9b";
  const call = (name: string, args: object, f?: typeof fetch, extra: Partial<Config> = {}) =>
    rpc("tools/call", { name, arguments: args }, f, extra);
  const text = (r: { result: { content: { text: string }[] } }) => r.result.content[0]?.text ?? "";

  it("asks before a sensitive call and runs it with the token it issued", async () => {
    const f = ok({ id: "d" });
    const args = { orgId: "o", catalogId: "x", name: "n", config: {} };
    const first = await call("create_destination", args, f);
    expect(f).not.toHaveBeenCalled();
    const body = JSON.parse(text(first));
    expect(body).toMatchObject({ confirmationRequired: true, expiresInSeconds: 300 });
    expect(body.confirmationToken).toMatch(/^bvc_[0-9a-f]{32}$/);
    await call("create_destination", { ...args, confirmationToken: body.confirmationToken }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://a/api/v1/destinations?orgId=o&org=o");
    // neither confirmation field is forwarded to the API
    expect(JSON.parse(String(((f.mock.calls[0] ?? [])[1] as RequestInit).body))).not.toHaveProperty(
      "confirmationToken",
    );
  });
  it("a bare confirm: true does not confirm anything", async () => {
    const f = ok({});
    const r = await call("rotate_key", { orgId: "o", id: ID, confirm: true }, f);
    expect(JSON.parse(text(r)).confirmationRequired).toBe(true);
    expect(f).not.toHaveBeenCalled();
    const forged = await call("rotate_key", { orgId: "o", id: ID, confirmationToken: "bvc_x" }, f);
    expect(text(forged)).toContain("confirmation_token_invalid");
    expect(forged.result.isError).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
  it("a token works once", async () => {
    const f = ok({});
    const args = { orgId: "o", id: ID };
    const { confirmationToken } = JSON.parse(text(await call("rotate_key", args, f)));
    await call("rotate_key", { ...args, confirmationToken }, f);
    expect(f).toHaveBeenCalledOnce();
    const again = await call("rotate_key", { ...args, confirmationToken }, f);
    expect(text(again)).toContain("confirmation_token_invalid");
    expect(f).toHaveBeenCalledOnce();
  });
  it("a token for one key cannot rotate another, and is spent by trying", async () => {
    const f = ok({});
    const { confirmationToken } = JSON.parse(
      text(await call("rotate_key", { orgId: "o", id: ID }, f)),
    );
    const other = await call("rotate_key", { orgId: "o", id: OTHER, confirmationToken }, f);
    expect(text(other)).toContain("confirmation_arguments_changed");
    const back = await call("rotate_key", { orgId: "o", id: ID, confirmationToken }, f);
    expect(text(back)).toContain("confirmation_token_invalid");
    expect(f).not.toHaveBeenCalled();
  });
  it("a token for one tool cannot run another", async () => {
    const f = ok({});
    const { confirmationToken } = JSON.parse(
      text(await call("rotate_key", { orgId: "o", id: ID }, f)),
    );
    const r = await call("revoke_key", { orgId: "o", id: ID, confirmationToken }, f);
    expect(text(r)).toContain("confirmation_token_invalid");
    expect(f).not.toHaveBeenCalled();
  });
  it("an old token is refused as expired", async () => {
    const f = ok({});
    const now = vi.spyOn(Date, "now");
    try {
      const args = { orgId: "o", id: ID };
      const { confirmationToken } = JSON.parse(text(await call("rotate_key", args, f)));
      now.mockReturnValue(Date.now() + 301_000);
      const r = await call("rotate_key", { ...args, confirmationToken }, f);
      expect(text(r)).toContain("confirmation_token_expired");
      expect(f).not.toHaveBeenCalled();
    } finally {
      now.mockRestore();
    }
  });
  it("uses the store the transport injects", async () => {
    const kept = new Map<string, { hash: string; tool: string; argsHash: string; exp: number }>();
    const confirmations = {
      issue: async (r: { hash: string; tool: string; argsHash: string; exp: number }) =>
        void kept.set(r.hash, r),
      redeem: async (h: string) => {
        const r = kept.get(h) ?? null;
        kept.delete(h);
        return r;
      },
    };
    const f = ok({});
    const args = { orgId: "o", id: ID };
    const { confirmationToken } = JSON.parse(
      text(await call("rotate_key", args, f, { confirmations })),
    );
    expect(kept.size).toBe(1);
    expect(JSON.stringify([...kept.values()])).not.toContain(confirmationToken);
    await call("rotate_key", { ...args, confirmationToken }, f, { confirmations });
    expect(f).toHaveBeenCalledOnce();
    expect(kept.size).toBe(0);
  });
  it("sharing beyond private needs confirmation; private does not", async () => {
    const f = ok({ id: "p" });
    const r = await call("register_property", { orgId: "o", sharingMode: "network" }, f);
    expect(text(r)).toContain("confirmationRequired");
    expect(f).not.toHaveBeenCalled();
    await call("register_property", { orgId: "o" }, f);
    expect(f).toHaveBeenCalledOnce();
  });
  it("save_flag sends the prod confirmation header only once the user confirmed", async () => {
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
    await call("save_flag", args, f);
    await call("save_flag", { ...args, confirm: true }, f); // asks, does not send
    expect(f).toHaveBeenCalledOnce();
    await confirmed("save_flag", { ...args, confirm: true }, f);
    const h = (i: number) =>
      (f.mock.calls[i]?.[1] as RequestInit)?.headers as Record<string, string>;
    expect(h(0)["x-confirm-environment"]).toBeUndefined();
    expect(h(1)["x-confirm-environment"]).toBe("prod");
    const sent = JSON.parse((f.mock.calls[1]?.[1] as RequestInit)?.body as string);
    expect(sent).not.toHaveProperty("confirm");
    expect(sent).not.toHaveProperty("confirmationToken");
  });
  it("override_aspect sends half-life, extra values, aliases and inferable (PF-46)", async () => {
    const f = ok({ key: "k" });
    await rpc(
      "tools/call",
      {
        name: "override_aspect",
        arguments: {
          orgId: "o",
          key: "k",
          halfLifeDays: 1,
          extraValues: ["new_with_tags"],
          valueAliases: { NWT: "new_with_tags" },
          inferable: false,
        },
      },
      f,
    );
    const call = f.mock.calls[0];
    expect(String(call?.[0])).toContain("/aspects/k/override");
    expect(JSON.parse((call?.[1] as RequestInit)?.body as string)).toEqual({
      halfLifeDays: 1,
      extraValues: ["new_with_tags"],
      valueAliases: { NWT: "new_with_tags" },
      inferable: false,
    });
  });
  it("tools that can be sensitive list the token property", async () => {
    const r = await rpc("tools/list", {});
    for (const n of ["rotate_key", "override_aspect", "save_flag", "put_group"]) {
      const t = r.result.tools.find((x: { name: string }) => x.name === n);
      expect(t.inputSchema.properties.confirmationToken.type).toBe("string");
    }
    const who = r.result.tools.find((x: { name: string }) => x.name === "whoami");
    expect(who.inputSchema.properties.confirmationToken).toBeUndefined();
  });
});

describe("confirmation through the client (elicitation)", () => {
  const ID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
  const args = { orgId: "o", id: ID };
  const go = (elicit: NonNullable<Config["elicit"]>, f: typeof fetch) =>
    rpc("tools/call", { name: "rotate_key", arguments: args }, f, { elicit });

  it("asks the user with the change as the message and runs the tool on accept", async () => {
    const f = ok({});
    const elicit = vi.fn<NonNullable<Config["elicit"]>>(async () => ({
      action: "accept",
      content: { approve: true },
    }));
    const r = await go(elicit, f);
    expect(elicit).toHaveBeenCalledOnce();
    const q = elicit.mock.calls[0]?.[0];
    expect(q?.message).toContain(ID);
    expect(q?.requestedSchema).toMatchObject({ required: ["approve"] });
    expect(q?.tool).toBe("rotate_key");
    expect(f).toHaveBeenCalledOnce();
    expect(r.result.isError).toBeUndefined();
  });
  it("decline, cancel and an accept without approval all stop the call", async () => {
    for (const answer of [
      { action: "decline" },
      { action: "cancel" },
      { action: "accept", content: { approve: false } },
    ] as const) {
      const f = ok({});
      const r = await go(async () => answer, f);
      expect(r.result).toMatchObject({
        isError: true,
        content: [{ text: "Declined by the user." }],
      });
      expect(f).not.toHaveBeenCalled();
    }
  });
  it("a timeout or failure falls back to the token flow", async () => {
    const f = ok({});
    const r = await go(async () => {
      throw new Error("elicitation timed out");
    }, f);
    expect(JSON.parse(r.result.content[0].text)).toMatchObject({ confirmationRequired: true });
    expect(f).not.toHaveBeenCalled();
  });
  it("is not used for a call that is not sensitive", async () => {
    const elicit = vi.fn<NonNullable<Config["elicit"]>>();
    await rpc("tools/call", { name: "list_keys", arguments: { orgId: "o" } }, ok([]), { elicit });
    expect(elicit).not.toHaveBeenCalled();
  });
});

describe("approval policy (CFG-8)", () => {
  const ID = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
  const DIGEST = "4238269b15b0e67899468d2eaee2093ee82573bd8d9cf6b60a164761231255c5";
  const gate = {
    error: "approval_required",
    kind: "keys",
    name: "K",
    op: "update",
  };
  /** An org whose policy gates key rotation: the write is refused until an approved request is sent. */
  const org = (approved: boolean) => {
    const filed: unknown[] = [];
    const f = vi.fn<typeof fetch>(async (u, init) => {
      const url = String(u);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      if (url.includes("/keys/"))
        return headers["x-config-approval"] === "ap1"
          ? Response.json({ secret: "bvk_new" })
          : Response.json(gate, { status: 409 });
      if (url.includes("/config/approvals") && init?.method === "POST") {
        filed.push(JSON.parse(String(init.body)));
        return Response.json({ id: "ap1", status: "pending" }, { status: 201 });
      }
      return Response.json(approved ? [{ id: "ap1", status: "approved" }] : []);
    });
    return { f, filed };
  };
  const rotate = async (f: typeof fetch) => {
    const r = await confirmed("rotate_key", { orgId: "o", id: ID }, f);
    return r.result.content[0].text as string;
  };

  it("files one approval for the refused write and tells the agent to wait", async () => {
    const { f, filed } = org(false);
    const out = JSON.parse(await rotate(f));
    expect(out).toMatchObject({ approvalRequired: true, approvalId: "ap1", status: "pending" });
    expect(out.next).toContain("second member");
    expect(filed).toEqual([
      {
        planDigest: DIGEST,
        summary: [{ op: "update", kind: "keys", name: "K", fields: [] }],
        comment: "requested by agent bivrotha-mcp",
      },
    ]);
    const lookup = String(f.mock.calls[1]?.[0]);
    expect(lookup).toContain(`digest=${DIGEST}`);
    expect(lookup).toContain("status=approved");
  });
  it("sends the approved request's id with the write", async () => {
    const { f, filed } = org(true);
    expect(await rotate(f)).toContain("bvk_new");
    expect(filed).toHaveLength(0);
    const last = f.mock.calls.at(-1)?.[1] as RequestInit;
    expect((last.headers as Record<string, string>)["x-config-approval"]).toBe("ap1");
  });
  it("an error that is not the gate passes through untouched", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("{}", { status: 500 }));
    const r = await confirmed("rotate_key", { orgId: "o", id: ID }, f);
    expect(r.result.isError).toBe(true);
    expect(f).toHaveBeenCalledOnce();
  });
  it("explains a pending or mismatched approval", () => {
    const hint = (e: string) => new HttpError(409, JSON.stringify({ error: e })).message;
    expect(hint("approval_not_approved")).toContain("second member must approve");
    expect(hint("approval_digest_mismatch")).toContain("different change");
  });
});

describe("canonical hashes", () => {
  it("sort keys at every level, as the CLI's planDigest does", async () => {
    expect(canonicalJson({ b: 1, a: [2, { d: "x", c: undefined }] })).toBe(
      '{"a":[2,{"c":null,"d":"x"}],"b":1}',
    );
    expect(await canonicalHash({ b: 1, a: [2, { d: "x", c: null }] })).toBe(
      "9fe55546c39bd0823ed23b98aba2318428d7d3bd840e1f8557bfe85ff14c2b5a",
    );
    expect(await sha256Hex("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });
});

describe("calls", () => {
  const call = (name: string, args: object, f?: typeof fetch) =>
    rpc("tools/call", { name, arguments: args }, f);
  it("calls the management API with bearer auth", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"id":"p"}'));
    const r = await rpc("tools/call", { name: "register_property", arguments: { orgId: "o" } }, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/properties");
    expect(r.result.content[0].text).toContain('"p"');
  });
  it("rotate_key passes the overlap window", async () => {
    const f = ok({});
    const id = "8e1c1d0e-8f43-4d5e-9a57-0d7f0d7d4b8a";
    await confirmed("rotate_key", { orgId: "o", id, overlapHours: 0 }, f);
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
  it("an HTTP failure says whether to try again and when (DX-81)", async () => {
    const limited = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify({
            error: "rate_limited",
            message: "slow",
            retryable: true,
            retryAfter: 12,
          }),
          { status: 429 },
        ),
    );
    const r = await rpc("tools/call", { name: "list_schemas", arguments: { orgId: "o" } }, limited);
    expect(r.result.isError).toBe(true);
    expect(r.result.structuredContent).toEqual({ retryable: true, retryAfter: 12 });
    expect(r.result.content[0].text).toContain("(retryable, wait 12 s)");
    const refused = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ error: "invalid_request", retryable: false }), {
          status: 400,
        }),
    );
    const n = await rpc("tools/call", { name: "list_schemas", arguments: { orgId: "o" } }, refused);
    expect(n.result.structuredContent).toEqual({ retryable: false });
    expect(n.result.content[0].text).toContain("(not retryable)");
    // an older server: the status decides, and Retry-After is read
    const old = vi.fn<typeof fetch>(
      async () => new Response("down", { status: 503, headers: { "retry-after": "4" } }),
    );
    const o = await rpc("tools/call", { name: "list_schemas", arguments: { orgId: "o" } }, old);
    expect(o.result.structuredContent).toEqual({ retryable: true, retryAfter: 4 });
  });
  it("sends recommend as the one recommend body to POST /recommend", async () => {
    const f = ok({ items: [] });
    await rpc(
      "tools/call",
      {
        name: "recommend",
        arguments: {
          orgId: "o",
          subject: "s",
          slot: "pdp_cross_sell",
          strategy: "lookalike",
          context: { localHour: 21, utm: { source: "google" } },
          consent: { purposes: ["personalization_site"] },
          filters: { inStock: true },
        },
      },
      f,
    );
    expect(f.mock.calls[0]?.[0]).toBe("http://a/api/v1/recommend?orgId=o&org=o");
    expect(JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string)).toEqual({
      subject: "s",
      slot: "pdp_cross_sell",
      strategy: "lookalike",
      context: { localHour: 21, utm: { source: "google" } },
      consent: { purposes: ["personalization_site"] },
      filters: { inStock: true },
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
    expect(b.actor).toEqual({ kind: "agent", id: "mcp" });
    expect(b.eventId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(JSON.parse(r.result.content[0].text).eventId).toBe(b.eventId);
    expect(uuidv7(0).startsWith("00000000-0000-7")).toBe(true);
  });
  it("send_test_event states the region and GPC on the event context (CS-3, CS-4)", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"accepted":1}'));
    const args = { event: "e", country: "US", subdivision: "CA", gpc: true };
    await rpc("tools/call", { name: "send_test_event", arguments: args }, f);
    const b = JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string);
    expect(b.context).toEqual({ country: "US", subdivision: "CA", gpc: true });
    // a subdivision without a country is dropped, and no context is sent when nothing is set
    const bare = { event: "e", subdivision: "CA" };
    await rpc("tools/call", { name: "send_test_event", arguments: bare }, f);
    const b2 = JSON.parse((f.mock.calls[1]?.[1] as RequestInit)?.body as string);
    expect(b2.context).toBeUndefined();
  });
  it("send_test_event carries the sender's seq and refuses a negative one (EV-26)", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response('{"accepted":1}'));
    await rpc("tools/call", { name: "send_test_event", arguments: { event: "e", seq: 5 } }, f);
    expect(JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string).seq).toBe(5);
    await rpc("tools/call", { name: "send_test_event", arguments: { event: "e" } }, f);
    expect(JSON.parse((f.mock.calls[1]?.[1] as RequestInit)?.body as string)).not.toHaveProperty(
      "seq",
    );
    const bad = await rpc(
      "tools/call",
      { name: "send_test_event", arguments: { event: "e", seq: -1 } },
      f,
    );
    expect(f).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(bad)).toContain("seq must be a non-negative whole number");
  });
  it("register_property and update_property send the time zone (EV-30)", async () => {
    const f = ok();
    await call("register_property", { orgId: "o", timezone: "Europe/Oslo" }, f);
    expect(JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string).timezone).toBe(
      "Europe/Oslo",
    );
    await call("update_property", { orgId: "o", propertyId: "p", timezone: "UTC" }, f);
    expect(JSON.parse((f.mock.calls[1]?.[1] as RequestInit)?.body as string)).toEqual({
      timezone: "UTC",
    });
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
    // operator_access_approve approves an operator's grant and approve_learned_schema a learned
    // schema: neither approves an audience
    const approves = (n: string) =>
      /approve/.test(n) && !n.startsWith("operator_access_") && n !== "approve_learned_schema";
    expect(all.some(approves)).toBe(false);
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
      if (u.includes("/properties/p/readiness"))
        return Response.json({
          propertyId: "p",
          ready: false,
          done: 1,
          total: 2,
          steps: [
            { id: "api_reachable", ok: true, manual: false, detail: "ok", fixUrl: "http://a/x" },
            {
              id: "dpa_signed",
              ok: false,
              manual: false,
              detail: "Sign it.",
              fixUrl: "http://a/y",
            },
          ],
        });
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
      "deprecations",
      "sdk.versions",
      "profile.limits",
      "readiness:api_reachable",
      "readiness:dpa_signed",
    ]);
    // an open readiness step warns with the page that fixes it; it never fails the doctor run
    expect(out.checks.at(-1)).toMatchObject({ status: "warn" });
    expect(out.checks.at(-1).detail).toContain("Fix: http://a/y");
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

  it("keeps the server of an operation that names its own (the merged document)", () => {
    const c = postmanFromOpenApi({
      info: { title: "T" },
      servers: [{ url: "/api/v1" }],
      paths: {
        "/v1/events": {
          post: { summary: "x", servers: [{ url: "https://edge.example.test" }] },
        },
      },
    }) as { item: { request: { url: { raw: string; host: string[] } } }[] };
    expect(c.item[0]?.request.url.raw).toBe("https://edge.example.test/v1/events");
    expect(c.item[0]?.request.url.host).toEqual(["https://edge.example.test"]);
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
  it("clear_preferences DELETEs with the chosen source", async () => {
    const f = ok({});
    const args = { orgId: "o", subject: "u1", source: "inferred" };
    // clearing is a change the user confirms (PF-118): nothing is sent before the token comes back
    await rpc("tools/call", { name: "clear_preferences", arguments: args }, f);
    expect(f).not.toHaveBeenCalled();
    await confirmed("clear_preferences", args, f);
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("DELETE");
    const url = String(f.mock.calls[0]?.[0]);
    expect(url).toContain("/api/v1/profiles/preferences?");
    expect(url).toContain("subject=u1");
    expect(url).toContain("source=inferred");
  });
  it("set_preferences_batch PUTs the rows to the batch route and caps them at 1000", async () => {
    const f = ok({ results: [], written: 0, failed: 0, ok: true });
    const rows = [{ subject: "u1", values: { size: ["M"] }, setAt: "2025-03-01T10:00:00Z" }];
    await rpc("tools/call", { name: "set_preferences_batch", arguments: { orgId: "o", rows } }, f);
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PUT");
    expect(String(f.mock.calls[0]?.[0])).toContain("/api/v1/profiles/preferences/batch?");
    expect(JSON.parse(String(init.body))).toEqual({ rows });
    const many = Array.from({ length: 1001 }, (_, i) => ({ subject: `u${i}`, values: {} }));
    const r = await rpc(
      "tools/call",
      { name: "set_preferences_batch", arguments: { orgId: "o", rows: many } },
      f,
    );
    expect(f).toHaveBeenCalledOnce();
    expect(JSON.stringify(r)).toContain("1..1000");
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
