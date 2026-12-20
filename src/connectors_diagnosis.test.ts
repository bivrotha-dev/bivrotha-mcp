import { expect, it } from "vitest";
import { handleLine } from "./server.ts";

const org = "00000000-0000-4000-8000-000000000001";

async function call(name: string, args: Record<string, unknown>, answer: unknown) {
  const seen: { url: string; method?: string; body?: unknown }[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    seen.push({
      url: String(url),
      ...(init?.method ? { method: init.method } : {}),
      ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
    });
    return new Response(JSON.stringify(answer), { status: 200 });
  }) as unknown as typeof globalThis.fetch;
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
    { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch },
  );
  expect(JSON.parse(out ?? "{}").result.isError).not.toBe(true);
  return seen;
}

it("test_connector_source posts the sample to the source's dry-run route", async () => {
  const seen = await call(
    "test_connector_source",
    {
      orgId: org,
      connector: "generic",
      sourceKey: "orders form",
      body: "type=signup&user=u1",
      contentType: "application/x-www-form-urlencoded",
      headers: { "X-Event": "signup" },
      checkSignature: true,
      mapping: { event_name: "$.type", subject: "$.user" },
    },
    { wouldAccept: true, events: [] },
  );
  expect(seen).toHaveLength(1);
  expect(seen[0]?.method).toBe("POST");
  const u = new URL(seen[0]?.url ?? "");
  expect(u.pathname).toBe("/api/v1/connectors/generic/orders%20form/test");
  expect(u.searchParams.get("orgId")).toBe(org);
  expect(seen[0]?.body).toEqual({
    body: "type=signup&user=u1",
    headers: { "X-Event": "signup" },
    contentType: "application/x-www-form-urlencoded",
    checkSignature: true,
    mapping: { event_name: "$.type", subject: "$.user" },
  });
});

it("test_connector_source takes a JSON object body and sends nothing it was not given", async () => {
  const seen = await call(
    "test_connector_source",
    { orgId: org, connector: "generic", sourceKey: "k", body: { type: "x" } },
    { wouldAccept: false, events: [], refusal: { code: "bad_payload", message: "m" } },
  );
  expect(seen[0]?.body).toEqual({ body: { type: "x" } });
});

it("connector_source_stats reads the counters over the window", async () => {
  const seen = await call(
    "connector_source_stats",
    { orgId: org, connector: "generic", sourceKey: "k", days: 30 },
    { totals: {} },
  );
  const u = new URL(seen[0]?.url ?? "");
  expect(seen[0]?.method).toBeUndefined();
  expect(u.pathname).toBe("/api/v1/connectors/generic/k/stats");
  expect(u.searchParams.get("days")).toBe("30");
});
