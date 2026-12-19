import { describe, expect, it, vi } from "vitest";
import { tool } from "./schema_violations.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o",
  fetch: f,
});

describe("schema_violations (EV-62)", () => {
  it("sends the grouping and every filter to GET /schemas/violations", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ rows: [], truncated: false }));
    await tool.run(
      {
        groupBy: ["event", "path", "source", "sdkVersion"],
        from: "2026-12-19T10:00:00Z",
        to: "2026-12-19T11:00:00Z",
        event: "purchase",
        rule: "type:money",
        source: "shop-ios",
        outcome: "rejected",
        limit: 20,
      },
      cfg(f),
    );
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.origin + u.pathname).toBe("http://a/api/v1/schemas/violations");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      orgId: "o",
      org: "o",
      propertyId: "p",
      groupBy: "event,path,source,sdkVersion",
      from: "2026-12-19T10:00:00Z",
      to: "2026-12-19T11:00:00Z",
      event: "purchase",
      rule: "type:money",
      source: "shop-ios",
      outcome: "rejected",
      limit: "20",
    });
  });

  it("asks for the default grouping when none is given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ rows: [] }));
    await tool.run({}, cfg(f));
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.searchParams.has("groupBy")).toBe(false);
  });
});
