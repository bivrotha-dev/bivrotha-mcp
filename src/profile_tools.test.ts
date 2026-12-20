import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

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
// The registry file is in the monorepo only; the public mirror has no data/ directory.
const registry = new URL("../../../data/profile-sections.json", import.meta.url);
const query = (f: ReturnType<typeof ok>) => new URL(String(f.mock.calls[0]?.[0])).searchParams;

describe("lookup_profile (PF-5, PF-6)", () => {
  it("sends the section options and the include list", async () => {
    const f = ok();
    await rpc(
      "lookup_profile",
      {
        subject: "u1",
        include: ["interests", "groups"],
        keys: ["interest.private/brand/*"],
        interestsLimit: 5,
        interestsMinScore: 0.25,
        interestsPrefix: ["private/brand/", "fashion/"],
        lastEventsLimit: 50,
      },
      f,
    );
    const q = query(f);
    expect(q.get("include")).toBe("interests,groups");
    expect(q.get("keys")).toBe("interest.private/brand/*");
    expect(q.get("interests.limit")).toBe("5");
    expect(q.get("interests.minScore")).toBe("0.25");
    expect(q.get("interests.prefix")).toBe("private/brand/,fashion/");
    expect(q.get("lastEvents.limit")).toBe("50");
  });

  it("sends none of them when none are given", async () => {
    const f = ok();
    await rpc("lookup_profile", { subject: "u1" }, f);
    for (const k of ["include", "keys", "interests.limit", "interests.prefix", "lastEvents.limit"])
      expect(query(f).has(k), k).toBe(false);
  });

  it.skipIf(!existsSync(registry))("offers exactly the sections of the registry", () => {
    const fx = JSON.parse(readFileSync(registry, "utf8")) as { sections: { name: string }[] };
    const tool = TOOLS.find((t) => t.name === "lookup_profile");
    const include = (
      tool?.inputSchema as { properties: { include: { items: { enum: string[] } } } }
    )?.properties.include;
    // computed.meta (PF-89) is a token beside the sections, not a section of the registry
    expect(include.items.enum.filter((n) => n !== "computed.meta")).toEqual(
      fx.sections.map((s) => s.name),
    );
    expect(include.items.enum).toContain("computed.meta");
  });
});

describe("list_groups (PF-27)", () => {
  it("sends the filters, with traits as filter[trait.<key>]", async () => {
    const f = ok();
    await rpc(
      "list_groups",
      {
        kind: "store",
        member: "account:42",
        role: "staff",
        traits: { plan: "pro", seats: 5 },
        sort: "-members",
        search: "acme",
        cursor: "c1",
        limit: 20,
      },
      f,
    );
    expect(String(f.mock.calls[0]?.[0])).toContain("/api/v1/profiles/groups/list?");
    const q = query(f);
    expect(q.get("kind")).toBe("store");
    expect(q.get("member")).toBe("account:42");
    expect(q.get("role")).toBe("staff");
    expect(q.get("filter[trait.plan]")).toBe("pro");
    expect(q.get("filter[trait.seats]")).toBe("5");
    expect(q.get("sort")).toBe("-members");
    expect(q.get("search")).toBe("acme");
    expect(q.get("cursor")).toBe("c1");
    expect(q.get("limit")).toBe("20");
  });

  it("refuses more than three trait filters before calling the API", async () => {
    const f = ok();
    const r = await rpc("list_groups", { traits: { a: 1, b: 1, c: 1, d: 1 } }, f);
    expect(f).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).toMatch(/at most 3/);
  });
});
