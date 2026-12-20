import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const call = async (name: string, args: unknown, f: typeof fetch) =>
  JSON.parse(
    (await handleLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
      { ...base, fetch: f },
    )) ?? "null",
  );
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ removed: true }));

describe("identity contact tools", () => {
  it("list_identity_contacts reads the subject's masked contacts", async () => {
    const f = ok();
    await call("list_identity_contacts", { subject: "u 1" }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("http://a/api/v1/identity/contacts?");
    expect(String(url)).toContain("subject=u+1");
    expect(init?.method ?? "GET").toBe("GET");
  });
  it("remove_identity_contact asks for confirmation, then deletes by id", async () => {
    const f = ok();
    const args = { subject: "u1", id: "bvt1.1.1.9f2c" };
    await call("remove_identity_contact", args, f);
    expect(f).not.toHaveBeenCalled();
    const first = await call("remove_identity_contact", args, f);
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call("remove_identity_contact", { ...args, confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/identity/contacts/bvt1.1.1.9f2c?");
    expect(String(url)).toContain("subject=u1");
    expect(init?.method).toBe("DELETE");
  });
});
