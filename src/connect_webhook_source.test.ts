import { expect, it } from "vitest";
import { handleLine } from "./server.ts";

const org = "00000000-0000-4000-8000-000000000001";
const property = "00000000-0000-4000-8000-000000000002";

// MK-77: one call connects a preset; the server applies the preset mapping and the overrides.
it("connect_webhook_source posts the preset as the integration with the overrides as mapping", async () => {
  const seen: { url: string; method?: string; body?: unknown }[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    seen.push({
      url: String(url),
      ...(init?.method ? { method: init.method } : {}),
      ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
    });
    return new Response(
      JSON.stringify({
        integration: "acme",
        sourceKey: "store-1",
        ingestUrl: "http://e/v1/connectors/generic?source=store-1",
        secret: "whsec_x",
      }),
      { status: 201 },
    );
  }) as unknown as typeof globalThis.fetch;
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "connect_webhook_source",
        arguments: {
          orgId: org,
          preset: "acme",
          propertyId: property,
          sourceKey: "store-1",
          overrides: { subject: "$.user.id" },
        },
      },
    }),
    { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch },
  );
  expect(JSON.parse(out ?? "{}").result.isError).not.toBe(true);
  expect(seen).toHaveLength(1);
  expect(seen[0]?.method).toBe("POST");
  expect(new URL(seen[0]?.url ?? "").pathname).toBe("/api/v1/integrations");
  expect(seen[0]?.body).toEqual({
    orgId: org,
    propertyId: property,
    integration: "acme",
    sourceKey: "store-1",
    mapping: { subject: "$.user.id" },
  });
});
