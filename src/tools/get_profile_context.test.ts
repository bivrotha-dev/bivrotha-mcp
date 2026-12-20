import { describe, expect, it, vi } from "vitest";
import { tool } from "./get_profile_context.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o1",
  fetch: f,
  sleep: async () => {},
});

const reply = () =>
  vi.fn<typeof fetch>(
    async () =>
      new Response(JSON.stringify({ known: true, access: { allowed: true }, version: "ab" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  );

describe("get_profile_context (MK-90)", () => {
  it("is a read of the context route, server key, purposes limited to three", () => {
    expect(tool.op).toBe("GET /v1/profiles/{subject}/context");
    expect(tool.access).toBe("read");
    const props = (tool.inputSchema as { properties: Record<string, { enum?: string[] }> })
      .properties;
    expect(props.purpose?.enum).toEqual(["personalization", "recommendations", "security"]);
  });

  it("sends only what was given", async () => {
    const f = reply();
    await tool.run({ subject: "a b" }, cfg(f));
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/v1/profiles/a%20b/context");
    expect([...url.searchParams.keys()]).toEqual([]);
  });

  it("accepts the security purpose and the options", async () => {
    const f = reply();
    await tool.run(
      {
        subject: "u1",
        purpose: "security",
        maxTokens: 120,
        topics: ["risk"],
        locale: "pt-BR",
        format: "json",
      },
      cfg(f),
    );
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      purpose: "security",
      maxTokens: "120",
      topics: "risk",
      locale: "pt-BR",
      format: "json",
    });
  });
});
