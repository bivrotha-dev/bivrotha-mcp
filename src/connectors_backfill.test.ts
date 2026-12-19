import { expect, it } from "vitest";
import { handleLine } from "./server.ts";

it("connectors_backfill posts the window and types to the source's backfill route", async () => {
  const seen: { url: string; method?: string; body?: unknown }[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    seen.push({
      url: String(url),
      ...(init?.method ? { method: init.method } : {}),
      body: JSON.parse(String(init?.body)),
    });
    return new Response(JSON.stringify({ jobId: "j1" }), { status: 202 });
  }) as unknown as typeof globalThis.fetch;
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "connectors_backfill",
        arguments: {
          orgId: "00000000-0000-4000-8000-000000000001",
          connector: "stripe",
          sourceKey: "stripe prod",
          since: "2026-01-01",
          types: ["invoice.paid"],
        },
      },
    }),
    { apiUrl: "http://a", edgeUrl: "http://e", token: "t", fetch },
  );
  expect(JSON.parse(out ?? "{}").result.isError).not.toBe(true);
  expect(seen).toHaveLength(1);
  expect(seen[0]?.method).toBe("POST");
  expect(new URL(seen[0]?.url ?? "").pathname).toBe(
    "/api/v1/connectors/stripe/stripe%20prod/backfill",
  );
  expect(seen[0]?.body).toEqual({ since: "2026-01-01", types: ["invoice.paid"] });
});
