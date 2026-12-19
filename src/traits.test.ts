import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t" };
const rpc = async (params: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params }), {
      ...base,
      fetch: f,
    })) ?? "null",
  );
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const O = "0b9f3c1e-5d2a-4a57-9a43-1c6f0e8d7b21";

describe("trait and panel tools (PF-12, PF-16)", () => {
  it("trait_history reads one key with a limit and cursor", async () => {
    const f = ok({ history: [] });
    await rpc(
      {
        name: "trait_history",
        arguments: { orgId: O, subject: "u1", key: "plan", limit: 5, cursor: "c1" },
      },
      f,
    );
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/profiles/traits/history");
    expect(url.searchParams.get("subject")).toBe("u1");
    expect(url.searchParams.get("key")).toBe("plan");
    expect(url.searchParams.get("limit")).toBe("5");
    expect(url.searchParams.get("cursor")).toBe("c1");
  });

  it("remove_trait asks for confirmation first and sends nothing until it has it", async () => {
    const f = ok({ status: "queued" });
    const first = await rpc(
      { name: "remove_trait", arguments: { orgId: O, subject: "u1", key: "store_count" } },
      f,
    );
    expect(f).not.toHaveBeenCalled();
    const asked = JSON.parse(first.result.content[0].text);
    expect(asked.confirmationRequired).toBe(true);
    expect(JSON.stringify(asked)).toContain("store_count");
    const second = await rpc(
      {
        name: "remove_trait",
        arguments: {
          orgId: O,
          subject: "u1",
          key: "store_count",
          confirmationToken: asked.confirmationToken,
        },
      },
      f,
    );
    expect(second.result.isError).toBeFalsy();
    const [url, init] = f.mock.calls[0] ?? [];
    expect((init as RequestInit).method).toBe("DELETE");
    const u = new URL(String(url));
    expect(u.pathname).toBe("/api/v1/profiles/traits");
    expect(u.searchParams.get("key")).toBe("store_count");
  });

  it("get_profile_panel joins include and traits into comma lists", async () => {
    const f = ok({});
    await rpc(
      {
        name: "get_profile_panel",
        arguments: {
          orgId: O,
          subject: "u1",
          include: ["computed", "groups"],
          traits: ["plan", "store_count"],
          top: 3,
        },
      },
      f,
    );
    const q = new URL(String(f.mock.calls[0]?.[0])).searchParams;
    expect(q.get("include")).toBe("computed,groups");
    expect(q.get("traits")).toBe("plan,store_count");
    expect(q.get("top")).toBe("3");
  });

  it("set_profile_panel_layout PUTs the layout with defaults for what is left out", async () => {
    const f = ok({});
    await rpc({ name: "set_profile_panel_layout", arguments: { orgId: O, traits: ["plan"] } }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/profiles/panel/layout");
    expect((init as RequestInit).method).toBe("PUT");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      orgId: O,
      include: [],
      traits: ["plan"],
      top: 5,
    });
  });

  it("get_profile_panel_layout reads the saved layout", async () => {
    const f = ok({ include: [], traits: [], top: 5 });
    await rpc({ name: "get_profile_panel_layout", arguments: { orgId: O } }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).pathname).toBe("/api/v1/profiles/panel/layout");
  });

  it("set_milestones PUTs the list and list_milestones asks for stats", async () => {
    const f = ok({});
    const milestones = [{ key: "signup", event: "signup" }];
    await rpc({ name: "set_milestones", arguments: { orgId: O, milestones } }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/milestones");
    expect((init as RequestInit).method).toBe("PUT");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ milestones });
    const g = ok({});
    await rpc({ name: "list_milestones", arguments: { orgId: O, stats: true } }, g);
    expect(new URL(String(g.mock.calls[0]?.[0])).searchParams.get("stats")).toBe("true");
  });
});
