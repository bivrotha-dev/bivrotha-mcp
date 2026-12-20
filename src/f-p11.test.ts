import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

// send_test_event is an edge tool: it is listed only with an edge key (apiKey + propertyId)
const base: Config = {
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o",
  apiKey: "k",
  propertyId: "p",
};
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

describe("send_test_event parties (MK-63)", () => {
  it("sends the parties and leaves the event's subject to the first", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ events: [] }));
    const parties = [
      { role: "seller", subject: { accountId: "s1" } },
      { role: "buyer", subject: { accountId: "b1" } },
    ];
    await call("send_test_event", { event: "order_completed", parties }, f);
    const sent = (f.mock.calls as unknown[][]).find((c) => String(c[0]).includes("/v1/events"));
    const body = JSON.parse(String((sent?.[1] as RequestInit)?.body));
    expect(body.parties).toEqual(parties);
    expect(body.subject).toEqual({});
  });
  it("refuses a malformed role before sending", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    const r = await call(
      "send_test_event",
      { event: "x", parties: [{ role: "Seller", subject: { accountId: "s1" } }] },
      f,
    );
    expect(JSON.stringify(r)).toMatch(/party role/);
    expect(f).not.toHaveBeenCalled();
  });
});
