import { describe, expect, it, vi } from "vitest";
import { handleLine } from "../server.ts";
import { tool as check } from "./check_sensitivity.ts";
import { tool as terms } from "./list_sensitive_terms.ts";

const cfg = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o1" };

describe("sensitivity tools (MK-51)", () => {
  it("check_sensitivity posts the batch with the org and no orgId in the body", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ results: [] }));
    await check.run(
      { propertyId: "p1", items: [{ id: "i1", title: "Kids rain jacket" }] },
      { ...cfg, fetch: f },
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/events/sensitivity-check?");
    expect(JSON.parse(String(init?.body))).toEqual({
      propertyId: "p1",
      items: [{ id: "i1", title: "Kids rain jacket" }],
    });
  });

  it("list_sensitive_terms reads the public list without a token", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ version: 3 }));
    await terms.run({ version: 3 }, { apiUrl: "http://a", edgeUrl: "http://e", fetch: f });
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://a/api/v1/events/sensitive-terms?version=3");
    expect(init?.headers).toBeUndefined();
    expect(typeof handleLine).toBe("function");
  });
});
