import { describe, expect, it, vi } from "vitest";
import { type Config, handleLine } from "./server.ts";

const base: Config = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", orgId: "o" };
const rpc = async (name: string, args: unknown, f: typeof fetch) =>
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
const ok = (body: unknown = {}) => vi.fn<typeof fetch>(async () => Response.json(body));
const J = "018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f";
const hit = (f: ReturnType<typeof ok>, i = 0) => {
  const [url, init] = f.mock.calls[i] ?? [];
  return { url: new URL(String(url)), init: (init ?? {}) as RequestInit };
};
const held = async (name: string, args: unknown) => {
  const f = ok();
  const r = await rpc(name, args, f);
  expect(f).not.toHaveBeenCalled();
  return JSON.parse(r.result.content[0].text).confirmationToken as string;
};

describe("journey enrolment, history and test-send tools (AJ-57, AJ-59)", () => {
  it("list_journey_enrolments passes the filters", async () => {
    const f = ok({ items: [] });
    await rpc(
      "list_journey_enrolments",
      { id: J, status: "active", step: "remind", holdout: false, subject: "account:a", limit: 5 },
      f,
    );
    const { url } = hit(f);
    expect(url.pathname).toBe(`/api/v1/journeys/${J}/enrolments`);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      orgId: "o",
      status: "active",
      step: "remind",
      holdout: "false",
      subject: "account:a",
      limit: "5",
    });
  });

  it("profile_journeys reads a person's history and list_journeys the list", async () => {
    const f = ok({ enrolments: [] });
    await rpc("profile_journeys", { subject: "account:a" }, f);
    expect(hit(f).url.pathname).toBe("/api/v1/profiles/journeys");
    expect(hit(f).url.searchParams.get("subject")).toBe("account:a");
    const g = ok([]);
    await rpc("list_journeys", {}, g);
    expect(hit(g).url.pathname).toBe("/api/v1/journeys");
  });

  it("enrol_in_journey, remove_from_journey and journey_test_send need the user's confirmation", async () => {
    const enrol = { id: J, subject: "account:a", skipHoldout: true };
    const token = await held("enrol_in_journey", enrol);
    const f = ok({ id: "1" });
    await rpc("enrol_in_journey", { ...enrol, confirmationToken: token }, f);
    expect(hit(f).url.pathname).toBe(`/api/v1/journeys/${J}/enrolments`);
    expect(hit(f).init.method).toBe("POST");
    expect(JSON.parse(String(hit(f).init.body))).toEqual({
      subject: "account:a",
      skipHoldout: true,
      orgId: "o",
    });

    const rm = { id: J, subject: "account:a" };
    const g = ok({ removed: true });
    await rpc(
      "remove_from_journey",
      { ...rm, confirmationToken: await held("remove_from_journey", rm) },
      g,
    );
    expect(hit(g).init.method).toBe("DELETE");
    expect(hit(g).url.searchParams.get("subject")).toBe("account:a");

    const ts = { id: J, step: "remind", subject: "account:qa-1" };
    const h = ok({ sendId: "9", test: true, status: "pending" });
    await rpc(
      "journey_test_send",
      { ...ts, confirmationToken: await held("journey_test_send", ts) },
      h,
    );
    expect(hit(h).url.pathname).toBe(`/api/v1/journeys/${J}/test-send`);
    // the journey is in the path, not the body
    expect(JSON.parse(String(hit(h).init.body))).toEqual({
      step: "remind",
      subject: "account:qa-1",
      orgId: "o",
    });
  });

  it("journey_test_send_state polls the send", async () => {
    const f = ok({ status: "delivered" });
    await rpc("journey_test_send_state", { id: J, sendId: "9" }, f);
    expect(hit(f).url.pathname).toBe(`/api/v1/journeys/${J}/test-send/9`);
  });
});
