import { describe, expect, it, vi } from "vitest";
import { tool as connect } from "./connect_destination_session.ts";
import { tool as flow } from "./destination_data_flow.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  orgId: "o1",
  fetch: f,
});
const ok = () => vi.fn<typeof fetch>(async () => Response.json({ ok: true }));

describe("destination data-flow tools (IN-94, IN-95)", () => {
  it("reads one destination's record with its window", async () => {
    const f = ok();
    await flow.run({ id: "d/1", from: "2026-12-01", to: "2026-12-19" }, cfg(f));
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/destinations/d%2F1/data-flow");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-19",
    });
  });

  it("without an id reads the org report, narrowed to a group", async () => {
    const f = ok();
    await flow.run({ groupId: "store_1" }, cfg(f));
    const u = new URL(String(f.mock.calls[0]?.[0]));
    expect(u.pathname).toBe("/api/v1/destinations/data-flow");
    expect(u.searchParams.get("filter[groupId]")).toBe("store_1");
  });

  it("opens a connect session and needs confirmation", async () => {
    expect(connect.access).toBe("sensitive");
    const f = ok();
    await connect.run({ groupId: "store_1", returnUrl: "https://shop.test/done" }, cfg(f));
    expect(f.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({
      groupId: "store_1",
      returnUrl: "https://shop.test/done",
    });
  });
});
