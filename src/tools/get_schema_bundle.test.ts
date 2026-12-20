import { describe, expect, it, vi } from "vitest";
import { tool } from "./get_schema_bundle.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o",
  fetch: f,
});

describe("get_schema_bundle (EV-64)", () => {
  it("reads GET /schemas/bundle with the property and format and returns the document", async () => {
    const doc = { title: "Bivrotha tracking plan", $defs: { purchase: { type: "object" } } };
    const f = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify(doc), {
          headers: { "content-type": "application/schema+json" },
        }),
    );
    const r = await tool.run({ propertyId: "pr_1", format: "registry" }, cfg(f));
    const [url] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.origin + u.pathname).toBe("http://a/api/v1/schemas/bundle");
    expect(u.searchParams.get("orgId")).toBe("o");
    expect(u.searchParams.get("propertyId")).toBe("pr_1");
    expect(u.searchParams.get("format")).toBe("registry");
    expect(r).toEqual(doc);
  });
  it("is a read tool", () => {
    expect(tool.access).toBe("read");
  });
});
