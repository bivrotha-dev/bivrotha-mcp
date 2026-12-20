import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS, visibleTools } from "./server.ts";

// PF-118: the MCP tools of the profile features.
const ORG = "00000000-0000-4000-8000-000000000001";
const cfg = (fetch: typeof globalThis.fetch, extra: Partial<Config> = {}): Config => ({
  apiUrl: "http://pf-p50",
  edgeUrl: "http://e",
  token: "t",
  orgId: ORG,
  fetch,
  ...extra,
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
const stub = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const sent = (f: ReturnType<typeof stub>, i = 0) => {
  const init = (f.mock.calls[i]?.[1] ?? {}) as RequestInit;
  const url = new URL(String(f.mock.calls[i]?.[0]));
  return {
    method: init.method ?? "GET",
    path: url.pathname.replace(/^\/api\/v1/, ""),
    q: url.searchParams,
    body: init.body ? JSON.parse(String(init.body)) : undefined,
    headers: (init.headers ?? {}) as Record<string, string>,
  };
};
/** Asks, then repeats the call with the token the server issued. */
const confirmed = async (c: Config, name: string, args: object) => {
  const first = await call(c, name, args);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call(c, name, { ...args, confirmationToken });
};

const READ = [
  "lookup_profiles",
  "list_profile_changes",
  "list_preference_definitions",
  "list_computed_traits",
  "list_predictions",
  "get_prediction",
  "identity_debug",
];
const WRITE = [
  "put_preference_definition",
  "put_computed_trait",
  "create_prediction",
  "update_prediction",
];
const SENSITIVE = [
  "delete_preference_definition",
  "delete_computed_trait",
  "retire_prediction",
  "clear_preferences",
];

describe("PF-118: tools of the profile features", () => {
  it("every named tool exists with the right access and a toolset", () => {
    const by = (n: string) => TOOLS.find((t) => t.name === n);
    for (const n of READ) expect(by(n)?.access, n).toBe("read");
    for (const n of WRITE) expect(by(n)?.access, n).toBe("write");
    for (const n of ["delete_preference_definition", "delete_computed_trait", "retire_prediction"])
      expect(by(n)?.access, n).toBe("sensitive");
    for (const n of [...READ, ...WRITE, ...SENSITIVE, "unmerge_identity"])
      expect(by(n)?.toolset, n).toBeTruthy();
  });

  it("lookup_profiles posts the batch and refuses a batch over the limit before sending", async () => {
    const f = stub({ profiles: [] });
    await call(cfg(f), "lookup_profiles", {
      subjects: ["a", "b"],
      purpose: "personalization",
      include: ["preferences", "segments"],
      keys: ["preference.size"],
    });
    const s = sent(f);
    expect(s.method).toBe("POST");
    expect(s.path).toBe("/profiles/lookup");
    expect(s.body).toEqual({
      subjects: ["a", "b"],
      purpose: "personalization",
      include: "preferences,segments",
      keys: "preference.size",
    });
    // 101 subjects need a narrow include; 1,000 with one; 25 with explain
    const many = (n: number) => Array.from({ length: n }, (_, i) => `u${i}`);
    for (const args of [
      { subjects: many(101) },
      { subjects: many(101), include: ["traits"] },
      { subjects: many(1001), include: ["segments"] },
      { subjects: many(26), include: ["segments"], explain: true },
    ]) {
      const g = stub();
      const r = await call(cfg(g), "lookup_profiles", args);
      expect(r.result.isError, JSON.stringify(Object.keys(args))).toBe(true);
      expect(r.result.content[0].text).toContain("over the limit");
      expect(g).not.toHaveBeenCalled();
    }
    const g = stub({ profiles: [] });
    await call(cfg(g), "lookup_profiles", { subjects: many(1000), include: ["segments", "state"] });
    expect(g).toHaveBeenCalledOnce();
  });

  it("list_profile_changes reads the management feed with kinds, after and subject", async () => {
    const f = stub({ changes: [], next: "c1" });
    await call(cfg(f), "list_profile_changes", {
      after: "c0",
      subject: "u1",
      kinds: ["consent_changed", "state_changed"],
      limit: 50,
    });
    const s = sent(f);
    expect(s.method).toBe("GET");
    expect(s.path).toBe("/profiles/changes");
    expect(s.q.get("kinds")).toBe("consent_changed,state_changed");
    expect(s.q.get("after")).toBe("c0");
    expect(s.q.get("subject")).toBe("u1");
    expect(s.q.get("limit")).toBe("50");
    expect(s.q.get("orgId")).toBe(ORG);
  });

  it("preference definitions: list, put and a confirmed delete", async () => {
    const f = stub([]);
    await call(cfg(f), "list_preference_definitions", {});
    expect(sent(f).path).toBe("/preferences/definitions");
    const g = stub({});
    await call(cfg(g), "put_preference_definition", {
      key: "style",
      type: "enum_list",
      allowed: ["vintage", "modern"],
      description: "Styles the person likes",
    });
    const p = sent(g);
    expect(p.method).toBe("PUT");
    expect(p.path).toBe("/preferences/definitions");
    expect(p.body).toEqual({
      key: "style",
      type: "enum_list",
      allowed: ["vintage", "modern"],
      description: "Styles the person likes",
    });
    const d = stub({ deleted: "style" });
    await confirmed(cfg(d), "delete_preference_definition", { key: "style" });
    expect(d).toHaveBeenCalledOnce();
    expect(sent(d).method).toBe("DELETE");
    expect(sent(d).q.get("key")).toBe("style");
  });

  it("computed traits: list, put, and delete only after confirmation", async () => {
    const f = stub([]);
    await call(cfg(f), "list_computed_traits", {});
    expect(sent(f).path).toBe("/computed-traits");
    const g = stub({});
    await call(cfg(g), "put_computed_trait", {
      name: "listings_created_30d",
      event: "listing_created",
      agg: "count",
      windowDays: 30,
    });
    expect(sent(g).method).toBe("PUT");
    expect(sent(g).body).toEqual({
      name: "listings_created_30d",
      event: "listing_created",
      agg: "count",
      windowDays: 30,
    });
    const d = stub({ deleted: "x" });
    const first = await call(cfg(d), "delete_computed_trait", { name: "listings_created_30d" });
    expect(JSON.parse(first.result.content[0].text).confirmationRequired).toBe(true);
    expect(d).not.toHaveBeenCalled();
    await confirmed(cfg(d), "delete_computed_trait", { name: "listings_created_30d" });
    expect(d).toHaveBeenCalledOnce();
    expect(sent(d).method).toBe("DELETE");
    expect(sent(d).q.get("name")).toBe("listings_created_30d");
  });

  it("predictions: list, get, create (one of template or spec), update with If-Match, retire", async () => {
    const f = stub([]);
    await call(cfg(f), "list_predictions", {});
    expect(sent(f).path).toBe("/predictions");
    const g = stub({});
    await call(cfg(g), "get_prediction", { name: "likely to buy" });
    expect(sent(g).path).toBe("/predictions/likely%20to%20buy");
    const c = stub({});
    await call(cfg(c), "create_prediction", { template: { kind: "likely_to_buy" } });
    expect(sent(c).method).toBe("POST");
    expect(sent(c).body).toEqual({ orgId: ORG, template: { kind: "likely_to_buy" } });
    const both = stub();
    const bad = await call(cfg(both), "create_prediction", { template: { kind: "x" }, spec: {} });
    expect(bad.result.isError).toBe(true);
    expect(both).not.toHaveBeenCalled();
    const u = stub({ name: "m" });
    await call(cfg(u), "update_prediction", {
      name: "m",
      spec: { horizonDays: 14 },
      ifMatch: 'W/"abc"',
    });
    const s = sent(u);
    expect(s.method).toBe("PUT");
    expect(s.path).toBe("/predictions/m");
    expect(s.body).toEqual({ horizonDays: 14 });
    expect(s.headers["if-match"]).toBe('W/"abc"');
    const r = stub({});
    await confirmed(cfg(r), "retire_prediction", { name: "m" });
    expect(sent(r).method).toBe("DELETE");
    expect(sent(r).path).toBe("/predictions/m");
  });

  it("identity_debug reads, and unmerge_identity needs confirmation unless it is a dry run", async () => {
    const f = stub({});
    await call(cfg(f), "identity_debug", { subject: "account:1" });
    expect(sent(f).path).toBe("/identity/debug");
    expect(sent(f).q.get("subject")).toBe("account:1");
    const u = stub({});
    const first = await call(cfg(u), "unmerge_identity", { subject: "account:1", mergeId: 7 });
    const asked = JSON.parse(first.result.content[0].text);
    expect(asked.confirmationRequired).toBe(true);
    expect(asked.change).toContain("Split merge 7 out of account:1");
    expect(u).not.toHaveBeenCalled();
    await confirmed(cfg(u), "unmerge_identity", { subject: "account:1", mergeId: 7 });
    expect(sent(u).method).toBe("POST");
    expect(sent(u).body).toEqual({ subject: "account:1", mergeId: 7 });
    const dry = stub({});
    await call(cfg(dry), "unmerge_identity", { subject: "account:1", mergeId: 7, dryRun: true });
    expect(dry).toHaveBeenCalledOnce();
    expect(sent(dry).body).toEqual({ subject: "account:1", mergeId: 7, dryRun: true });
  });

  it("clearing preferences, by clear_preferences or by a set of nothing but nulls, is confirmed", async () => {
    const f = stub({ cleared: 1 });
    const first = await call(cfg(f), "clear_preferences", { subject: "u1" });
    const asked = JSON.parse(first.result.content[0].text);
    expect(asked.confirmationRequired).toBe(true);
    expect(asked.change).toBe("Clear every stated preference of u1.");
    expect(f).not.toHaveBeenCalled();

    const g = stub({});
    const clears = await call(cfg(g), "set_preferences", {
      subject: "u1",
      values: { size: null, brand: null },
    });
    expect(JSON.parse(clears.result.content[0].text).confirmationRequired).toBe(true);
    expect(g).not.toHaveBeenCalled();
    // a write that sets a value, even beside a null, needs no confirmation
    await call(cfg(g), "set_preferences", { subject: "u1", values: { size: ["M"], brand: null } });
    expect(g).toHaveBeenCalledOnce();
  });

  it("read-only mode lists none of the new write or sensitive tools, and runs none", async () => {
    const ro = visibleTools(cfg(stub(), { readOnly: true })).map((t) => t.name);
    for (const n of READ) expect(ro, n).toContain(n);
    for (const n of [...WRITE, ...SENSITIVE, "unmerge_identity", "set_preferences"])
      expect(ro, n).not.toContain(n);
    const f = stub();
    const r = await call(cfg(f, { readOnly: true }), "delete_computed_trait", { name: "x" });
    expect(r.error.message).toContain("not available in this mode");
    expect(f).not.toHaveBeenCalled();
  });
});
