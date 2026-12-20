import { describe, expect, it, vi } from "vitest";
import { tool as approve } from "./approve_learned_schema.ts";
import { tool as learned } from "./list_learned_schemas.ts";
import { tool as settings } from "./put_schema_settings.ts";

const cfg = (f: typeof fetch) => ({
  apiUrl: "http://a",
  edgeUrl: "http://e",
  token: "t",
  orgId: "o",
  fetch: f,
});
const sent = (f: ReturnType<typeof vi.fn<typeof fetch>>) => {
  const [url, init] = f.mock.calls[0] ?? [];
  return { url: new URL(String(url)), init: init as RequestInit };
};

describe("learn mode and schema life-cycle tools (EV-60, EV-61)", () => {
  it("list_learned_schemas reads GET /learn", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({ drafts: [], learnAfterEvents: 20 }));
    await learned.run({ propertyId: "p1", event: "ui_filter_opened" }, cfg(f));
    const { url, init } = sent(f);
    expect(url.pathname).toBe("/api/v1/learn");
    expect(url.searchParams.get("event")).toBe("ui_filter_opened");
    expect(init.method ?? "GET").toBe("GET");
  });

  it("approve_learned_schema posts the draft, with reject and keepOnProperty when asked", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await approve.run({ eventName: "ui_filter_opened", keepOnProperty: true }, cfg(f));
    expect(JSON.parse(String(sent(f).init.body))).toEqual({
      eventName: "ui_filter_opened",
      version: 1,
      promoteTo: "property",
    });
    const g = vi.fn<typeof fetch>(async () => Response.json({}));
    await approve.run({ eventName: "x", version: 2, reject: true }, cfg(g));
    expect(JSON.parse(String(sent(g).init.body))).toEqual({
      eventName: "x",
      version: 2,
      reject: true,
    });
  });

  it("put_schema_settings sends renames and deprecations only when given", async () => {
    const f = vi.fn<typeof fetch>(async () => Response.json({}));
    await settings.run(
      { eventName: "item_viewed", aliases: ["listing_view"], fieldAliases: { listing: "item_id" } },
      cfg(f),
    );
    const body = JSON.parse(String(sent(f).init.body));
    expect(body).toMatchObject({ aliases: ["listing_view"], fieldAliases: { listing: "item_id" } });
    expect("deprecated" in body).toBe(false);
    expect("deprecatedFields" in body).toBe(false);
  });
});
