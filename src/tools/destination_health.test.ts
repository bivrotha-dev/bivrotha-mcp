import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
};

async function call(name: string, args: object, f: typeof fetch) {
  const line = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  return JSON.parse((await handleLine(line, { ...base, fetch: f })) ?? "null");
}

describe("destination health tools (IN-17)", () => {
  it("destination_health lists the states that are not ok by default", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ destinations: [] }));
    await call("destination_health", { orgId: "o" }, f);
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/destinations");
    expect(url.searchParams.get("filter[health]")).toBe("degraded,failing,needs_reauth,paused");
  });

  it("destination_health takes the states to list", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ destinations: [] }));
    await call("destination_health", { orgId: "o", states: ["paused"] }, f);
    expect(new URL(String(f.mock.calls[0]?.[0])).searchParams.get("filter[health]")).toBe("paused");
  });

  it("resume_destination asks for confirmation, then posts to /resume", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "d", health: { state: "ok" } }));
    const first = await call("resume_destination", { orgId: "o", id: "d1" }, f);
    expect(f).not.toHaveBeenCalled();
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call("resume_destination", { orgId: "o", id: "d1", confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/destinations/d1/resume");
    expect((init as RequestInit).method).toBe("POST");
  });
});

describe("destination OAuth tools (IN-18)", () => {
  it("start_destination_oauth asks for confirmation, then posts to /oauth/start", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ authorizeUrl: "https://v/a", state: "s", expiresAt: "x" }),
    );
    const first = await call(
      "start_destination_oauth",
      { orgId: "o", id: "d1", redirectAfter: "/integrations" },
      f,
    );
    expect(f).not.toHaveBeenCalled();
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call(
      "start_destination_oauth",
      { orgId: "o", id: "d1", redirectAfter: "/integrations", confirmationToken },
      f,
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/destinations/d1/oauth/start");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      redirectAfter: "/integrations",
    });
  });

  it("disconnect_destination_oauth asks for confirmation, then deletes /oauth", async () => {
    const f = vi.fn<typeof fetch>(async () =>
      Response.json({ disconnected: true, revoked: false }),
    );
    const first = await call("disconnect_destination_oauth", { orgId: "o", id: "d1" }, f);
    expect(f).not.toHaveBeenCalled();
    const { confirmationToken } = JSON.parse(first.result.content[0].text);
    await call("disconnect_destination_oauth", { orgId: "o", id: "d1", confirmationToken }, f);
    const [url, init] = f.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/api/v1/destinations/d1/oauth");
    expect((init as RequestInit).method).toBe("DELETE");
  });
});
