import { describe, expect, it, vi } from "vitest";
import type { Config } from "./server.ts";
import { tool } from "./tools/import_status.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o",
  apiKey: "k",
  propertyId: "p",
};

describe("import_status (EV-Q3)", () => {
  it("reads GET /v1/import/status from the edge", async () => {
    const body = {
      queued: 1200,
      oldestQueuedAt: "2026-12-19T09:58:30Z",
      processedLastMinute: 600,
      estimatedSecondsToDrain: 120,
      requestId: "r1",
    };
    const f = vi.fn<typeof fetch>(async () => Response.json(body));
    const out = await tool.run({}, { ...base, fetch: f });
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://e/v1/import/status");
    expect(init?.method ?? "GET").toBe("GET");
    expect(out).toEqual(body);
  });

  it("is a read tool with no input", () => {
    expect(tool.access).toBe("read");
    expect(tool.edge).toBe(true);
    expect((tool.inputSchema as { properties: object }).properties).toEqual({});
  });
});
