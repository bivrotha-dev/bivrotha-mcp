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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({}));
const sent = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return {
    url: String(url),
    method: init?.method,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};

describe("consent region policy tools (CS-7, CS-8, CS-9)", () => {
  it("resolve_consent_policy asks GET /consent/settings/resolve", async () => {
    const f = ok();
    await call("resolve_consent_policy", { country: "CA", subdivision: "QC", gpc: true }, f);
    const u = new URL(sent(f).url);
    expect(u.pathname).toBe("/api/v1/consent/settings/resolve");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      orgId: "o",
      country: "CA",
      subdivision: "QC",
      gpc: "1",
    });
    expect(u.searchParams.has("dnt")).toBe(false);
  });

  it("list_consent_region_groups and set_consent_region_group use the group routes", async () => {
    const f = ok();
    await call("list_consent_region_groups", {}, f);
    expect(new URL(sent(f).url).pathname).toBe("/api/v1/consent/region-groups");
    await call(
      "set_consent_region_group",
      { name: "OPT_IN", members: ["EEA", "UK", "CH", "CA-QC", "BR"], description: "mine" },
      f,
    );
    expect(sent(f, 1)).toMatchObject({
      url: "http://a/api/v1/consent/region-groups/OPT_IN",
      method: "PUT",
      body: { orgId: "o", members: ["EEA", "UK", "CH", "CA-QC", "BR"], description: "mine" },
    });
  });

  it("patch_consent_settings sends upsert and remove, and dryRun as the query", async () => {
    const f = ok();
    await call(
      "patch_consent_settings",
      {
        propertyId: "p1",
        upsert: [{ region: "CA-QC", mode: "opt_in" }],
        remove: ["DE"],
        ifVersion: 3,
        dryRun: true,
      },
      f,
    );
    expect(sent(f)).toEqual({
      url: "http://a/api/v1/consent/settings?dryRun=1",
      method: "PATCH",
      body: {
        orgId: "o",
        propertyId: "p1",
        upsert: [{ region: "CA-QC", mode: "opt_in" }],
        remove: ["DE"],
        ifVersion: 3,
      },
    });
  });

  it("set_consent_settings takes dryRun, note and ifVersion", async () => {
    const f = ok();
    await call("set_consent_settings", { regions: [], dryRun: true, note: "why", ifVersion: 0 }, f);
    expect(sent(f)).toMatchObject({
      url: "http://a/api/v1/consent/settings?dryRun=1",
      method: "PUT",
      body: { orgId: "o", regions: [], note: "why", ifVersion: 0 },
    });
  });

  it("versions are listed, read and activated", async () => {
    const f = ok();
    await call("list_consent_settings_versions", { propertyId: "p1", limit: 5 }, f);
    expect(new URL(sent(f).url).pathname).toBe("/api/v1/consent/settings/versions");
    expect(new URL(sent(f).url).searchParams.get("limit")).toBe("5");
    await call("list_consent_settings_versions", { version: 2, diffAgainst: 1 }, f);
    expect(new URL(sent(f, 1).url).pathname).toBe("/api/v1/consent/settings/versions/2");
    expect(new URL(sent(f, 1).url).searchParams.get("diff")).toBe("1");
    await call("activate_consent_settings_version", { version: 2, note: "undo" }, f);
    expect(sent(f, 2)).toEqual({
      url: "http://a/api/v1/consent/settings/versions/2/activate",
      method: "POST",
      body: { orgId: "o", note: "undo" },
    });
  });
});
