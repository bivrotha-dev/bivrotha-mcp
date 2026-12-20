import { describe, expect, it, vi } from "vitest";
import type { Config } from "./tools/_types.ts";
import { tool as retract } from "./tools/retract_event.ts";
import { tool as send } from "./tools/send_test_event.ts";

function cfg(calls: { url: string; init: RequestInit }[]): Config {
  return {
    apiUrl: "https://app.test",
    edgeUrl: "https://edge.test",
    apiKey: "bvk_x",
    propertyId: "p1",
    fetch: vi.fn<typeof fetch>(async (url, init) => {
      calls.push({ url: String(url), init: init ?? {} });
      return Response.json({ id: "e", retracted: true });
    }),
  };
}

describe("retract_event (MK-68)", () => {
  it("retracts one id with replacedBy and reason", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    await retract.run({ eventId: "e1", replacedBy: "e2", reason: "dup" }, cfg(calls));
    expect(calls[0]?.url).toBe("https://edge.test/v1/events/e1?replacedBy=e2&reason=dup");
    expect(calls[0]?.init.method).toBe("DELETE");
  });
  it("retracts a list through the batch route", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    await retract.run({ eventIds: ["a", "b"], reason: "x" }, cfg(calls));
    expect(calls[0]?.url).toBe("https://edge.test/v1/events/retract");
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({ ids: ["a", "b"], reason: "x" });
  });
  it("refuses a list with replacedBy and a call with no id", async () => {
    await expect(retract.run({ eventIds: ["a"], replacedBy: "b" }, cfg([]))).rejects.toThrow();
    await expect(retract.run({}, cfg([]))).rejects.toThrow("eventId or eventIds");
  });
});

describe("send_test_event revision (MK-67)", () => {
  it("sends the revision under the given eventId", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const r = (await send.run(
      { event: "order_completed", eventId: "e1", revision: 2 },
      cfg(calls),
    )) as { eventId: string };
    const body = JSON.parse(String(calls[0]?.init.body));
    expect(r.eventId).toBe("e1");
    expect(body.revision).toBe(2);
    expect(body.eventId).toBe("e1");
  });
  it("needs an eventId and a whole revision", async () => {
    await expect(send.run({ event: "x", revision: 2 }, cfg([]))).rejects.toThrow("eventId");
    await expect(send.run({ event: "x", eventId: "e", revision: 0 }, cfg([]))).rejects.toThrow();
  });
});
