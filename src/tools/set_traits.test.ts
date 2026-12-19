import { describe, expect, it, vi } from "vitest";
import { operatorFields, tool } from "./set_traits.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  apiKey: "k",
  propertyId: "p",
  fetch: f,
});

describe("set_traits (EV-74)", () => {
  it("sends the operators next to the attributes to POST /v1/traits", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ accepted: 1 }, { status: 202 }));
    await tool.run(
      {
        subject: "account:u1",
        traits: { plan: "pro", trial: null },
        setOnce: { first_connected: "alpha" },
        inc: { listings_count: 2 },
        append: { channels: ["alpha"] },
        remove: { channels: "old" },
        unset: ["legacy"],
        eventId: "0198f2a0-0000-7000-8000-000000000001",
      },
      cfg(f),
    );
    const [url, init] = f.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://e/v1/traits");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      eventId: "0198f2a0-0000-7000-8000-000000000001",
      subject: { accountId: "u1" },
      purposes: ["PURPOSE_PERSONALIZATION"],
      attributes: { plan: "pro", trial: null },
      $setOnce: { first_connected: "alpha" },
      $inc: { listings_count: 2 },
      $append: { channels: ["alpha"] },
      $remove: { channels: "old" },
      $unset: ["legacy"],
      actor: { kind: "agent", id: "mcp" },
    });
    expect(body.subject).not.toHaveProperty("propertyIdScoped");
  });

  it("uses the anonymous id as is and refuses an empty call", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}, { status: 202 }));
    await tool.run({ subject: "anon-1", inc: { n: 1 } }, cfg(f));
    const body = JSON.parse(String(f.mock.calls[0]?.[1]?.body));
    expect(body.subject).toEqual({ propertyIdScoped: "anon-1" });
    await expect(tool.run({ subject: "anon-1" }, cfg(f))).rejects.toThrow(/operator/);
  });

  it("maps only the operators that are given", () => {
    expect(operatorFields({ inc: { n: 1 } })).toEqual({ $inc: { n: 1 } });
    expect(operatorFields({})).toEqual({});
  });
});
