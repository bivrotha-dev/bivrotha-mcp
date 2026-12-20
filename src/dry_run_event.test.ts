import { describe, expect, it, vi } from "vitest";
import { handleLine } from "./server.ts";

const cfg = { apiUrl: "http://a", edgeUrl: "http://e", token: "t", apiKey: "k", propertyId: "p" };
const call = async (args: object, f: typeof fetch, c = cfg) => {
  const out = await handleLine(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "dry_run_event", arguments: args },
    }),
    { ...c, fetch: f },
  );
  return JSON.parse(out ?? "{}") as { result: { content: { text: string }[] } };
};

describe("dry_run_event (EV-24)", () => {
  it("asks ?dryRun=1 with the account and anonymous id and reports a merge", async () => {
    const receipt = {
      status: "valid",
      engine: { outcome: "accept" },
      engineConsent: { decision: "allow", reason: "allowed" },
      identity: { wouldCreate: false, wouldMerge: [{ from: "g", into: "k", eventsMoved: 3 }] },
    };
    const f = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ events: [receipt] })));
    const r = await call({ event: "identify", anonymousId: "anon-new", accountId: "acct" }, f);
    expect(String(f.mock.calls[0]?.[0])).toBe("http://e/v1/events?dryRun=1");
    const init = f.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(init.body as string)).toMatchObject({
      eventName: "identify",
      subject: { propertyIdScoped: "anon-new", accountId: "acct" },
    });
    const out = JSON.parse(r.result.content[0]?.text ?? "{}");
    expect(out).toMatchObject({ outcome: "accept", mergesPeople: true });
    expect(out.consent.decision).toBe("allow");
  });

  it("says the identity block is missing for a public key's answer", async () => {
    const receipt = {
      status: "valid",
      engineConsent: { decision: "drop", reason: "no_consent_signal" },
    };
    const f = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ events: [receipt] })));
    const r = await call({ event: "page_view", purposes: ["analytics", "advertising"] }, f);
    const out = JSON.parse(r.result.content[0]?.text ?? "{}");
    expect(out.identity).toContain("server key");
    expect(out.mergesPeople).toBeUndefined();
    const body = JSON.parse((f.mock.calls[0]?.[1] as RequestInit)?.body as string);
    expect(body.purposes).toEqual(["PURPOSE_ANALYTICS", "PURPOSE_ADVERTISING"]);
  });
});
