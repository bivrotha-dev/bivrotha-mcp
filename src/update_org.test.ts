import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const O = "0b9f3c1e-5d2a-4a57-9a43-1c6f0e8d7b21";
const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: O };
const call = async (args: unknown, f: typeof fetch, extra: Partial<Config> = {}) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "update_org", arguments: args },
      }),
      { ...base, ...extra, fetch: f },
    )) ?? "null",
  );

describe("update_org (F-P37)", () => {
  it("PATCHes the org with the notice contacts and no orgId in the body", async () => {
    const org = { id: O, contacts: { security: ["sec@example.com"] } };
    const f = vi.fn<typeof fetch>(async () => Response.json(org));
    const r = await call({ contacts: { security: ["sec@example.com"] } }, f);
    expect(f.mock.calls[0]?.[0]).toBe(`http://a/api/v1/orgs/${O}`);
    expect(f.mock.calls[0]?.[1]?.method).toBe("PATCH");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      contacts: { security: ["sec@example.com"] },
    });
    expect(JSON.parse(r.result.content[0].text)).toEqual(org);
  });

  it("is a write tool: refused in read-only mode", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const r = await call({ legalName: "Example Inc" }, f, { readOnly: true });
    expect(r.result?.isError ?? r.error).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });
});
