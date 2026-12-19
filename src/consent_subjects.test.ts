import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine, TOOLS } from "./server.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o",
  apiKey: "bvk_x",
  propertyId: "p",
};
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
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ subjects: [], nextCursor: null }));

describe("consent tools (CS-21, CS-22)", () => {
  it("list_consent_subjects is a read tool that sends the filters it was given", async () => {
    expect(TOOLS.find((t) => t.name === "list_consent_subjects")?.access).toBe("read");
    const f = ok();
    await call(
      "list_consent_subjects",
      {
        purpose: "advertising",
        state: "granted",
        noticeVersionNot: "v3",
        verified: true,
        limit: 2,
        cursor: "YQ",
      },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.origin + u.pathname).toBe("http://a/api/v1/consent/subjects");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      orgId: "o",
      purpose: "advertising",
      state: "granted",
      noticeVersionNot: "v3",
      verified: "true",
      limit: "2",
      cursor: "YQ",
    });
    expect(init?.method ?? "GET").toBe("GET");
  });

  it("profile_changes sends kinds as a comma list", async () => {
    const f = ok();
    await call(
      "profile_changes",
      { subject: "acct-9", kinds: ["consent_changed", "preference_changed"] },
      f,
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/v1/profiles/changes");
    expect(u.searchParams.get("kinds")).toBe("consent_changed,preference_changed");
    expect(u.searchParams.get("subject")).toBe("acct-9");
  });
});
