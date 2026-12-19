import { describe, expect, it, vi } from "vitest";
import { tool } from "./schema_impact.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o",
  fetch: f,
});

describe("schema_impact (DX-106)", () => {
  it("posts the changes to /schemas/impact and returns the references", async () => {
    const answer = {
      items: [{ event: "purchase", field: "currency", references: { audiences: [] } }],
    };
    const f = vi.fn<typeof fetch>(async () => Response.json(answer));
    const changes = [{ event: "purchase", field: "currency", change: "removed" }];
    const r = await tool.run({ changes }, cfg(f));
    const [url, init] = f.mock.calls[0] ?? [];
    const u = new URL(String(url));
    expect(u.origin + u.pathname).toBe("http://a/api/v1/schemas/impact");
    expect(u.searchParams.get("orgId")).toBe("o");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ changes });
    expect(r).toEqual(answer);
  });
  it("is a read tool: it changes nothing", () => {
    expect(tool.access).toBe("read");
  });
});
