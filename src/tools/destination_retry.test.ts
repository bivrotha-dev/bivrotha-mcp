import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "../server.ts";

const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
};

/** Asks, then repeats with the confirmation token the server issued (the way an agent must). */
async function confirmed(name: string, args: object, f: typeof fetch) {
  const call = async (a: object) => {
    const line = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: a },
    });
    return JSON.parse((await handleLine(line, { ...base, fetch: f })) ?? "null");
  };
  const first = await call(args);
  const { confirmationToken } = JSON.parse(first.result.content[0].text);
  return call({ ...args, confirmationToken });
}

describe("destination retry limits (IN-1)", () => {
  it("create_destination and update_destination send maxAttempts and maxAgeHours", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "d" }));
    await confirmed(
      "create_destination",
      {
        orgId: "o",
        catalogId: "webhook.signed",
        name: "n",
        config: {},
        maxAttempts: 3,
        maxAgeHours: 1,
        ratePerSec: 25,
      },
      f,
    );
    await confirmed(
      "update_destination",
      { orgId: "o", id: "d", config: {}, maxAttempts: 5, maxAgeHours: 48, ratePerSec: 0 },
      f,
    );
    const bodies = f.mock.calls.map((c) => JSON.parse(String((c[1] as RequestInit).body)));
    expect(bodies[0]).toMatchObject({ maxAttempts: 3, maxAgeHours: 1, ratePerSec: 25 });
    expect(bodies[1]).toMatchObject({ maxAttempts: 5, maxAgeHours: 48, ratePerSec: 0 });
  });
  it("leaves them out when the caller does not set them", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ id: "d" }));
    await confirmed("create_destination", { orgId: "o", catalogId: "x", name: "n", config: {} }, f);
    const body = JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit).body));
    expect(body).not.toHaveProperty("maxAttempts");
    expect(body).not.toHaveProperty("maxAgeHours");
    expect(body).not.toHaveProperty("ratePerSec");
  });
});
