import { describe, expect, it, vi } from "vitest";
import { MAX_ROWS, tool, traitRow } from "./set_traits_bulk.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  fetch: f,
});

describe("set_traits_bulk (EV-75)", () => {
  it("sends the rows to POST /v1/traits/batch with the operators and scope", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ accepted: 2 }, { status: 202 }));
    await tool.run(
      {
        rows: [
          { accountId: "u1", traits: { plan: "pro" }, inc: { logins: 1 }, scope: "property" },
          { accountId: "u2", unset: ["trial"], occurredAt: "2026-12-01T00:00:00Z" },
        ],
        atomic: true,
      },
      cfg(f),
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://e/v1/traits/batch?atomic=1");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      purposes: ["PURPOSE_PERSONALIZATION"],
      traits: [
        {
          subject: { accountId: "u1" },
          attributes: { plan: "pro" },
          $inc: { logins: 1 },
          scope: "property",
        },
        { subject: { accountId: "u2" }, $unset: ["trial"], occurredAt: "2026-12-01T00:00:00Z" },
      ],
    });
  });

  it("refuses a bad call before sending", () => {
    const f = vi.fn<typeof fetch>();
    expect(() => tool.run({}, cfg(f))).toThrow(/rows is required/);
    expect(() =>
      tool.run({ rows: Array(MAX_ROWS + 1).fill({ accountId: "u", traits: { a: 1 } }) }, cfg(f)),
    ).toThrow(/at most/);
    expect(() => traitRow({ traits: { a: 1 } }, 3)).toThrow(/rows\[3\]\.accountId/);
    expect(() => traitRow({ accountId: "u" }, 0)).toThrow(/sets nothing/);
    expect(() => traitRow({ accountId: "u", scope: "property" }, 0)).toThrow(/sets nothing/);
    expect(() => traitRow({ accountId: "u", traits: [1] }, 0)).toThrow(/traits must be an object/);
    expect(() => traitRow({ accountId: "u", traits: { a: 1 }, scope: "tenant" }, 0)).toThrow(
      /scope/,
    );
    expect(f).not.toHaveBeenCalled();
  });
});
